const MarksMapping = (() => {
  function value(cell) {
    let v = cell.value;
    // ExcelJS omits zero from the serialized formula object. The result getter retains it.
    if (v && typeof v === 'object' && ('formula' in v || 'sharedFormula' in v)) {
      v = cell.result ?? v.result;
    }
    if (v?.richText) v = v.richText.map(t => t.text).join('');
    if (typeof v === 'number') return String(v);
    return typeof v === 'string' ? v.trim() : '';
  }

  function scan(sheet, roster) {
    const rows = [], columns = new Set(), hits = new Map();
    sheet.eachRow(row => {
      const data = new Map(), issues = new Map();
      row.eachCell(cell => {
        const v = value(cell);
        const col = cell.col;
        columns.add(col);
        if (!v && cell.value && typeof cell.value === 'object') {
          if (cell.result?.error || cell.value.error) issues.set(col,'Formula error');
          else if (cell.formula && cell.result == null) issues.set(col,'Recalculate and save in Excel');
        }
        if (!v) return;
        data.set(col, v);
        if (roster.has(v)) hits.set(col, (hits.get(col) || 0) + 1);
      });
      if (data.size) rows.push({n: row.number, data, issues});
    });
    const cols = [...columns].sort((a,b)=>a-b);
    const label = v => (v || '').toLowerCase().replace(/[^a-z]+/g,' ').trim();
    const isId = v => /^(?:(?:student|std|stu|university|bracu) )?(?:id|identifier|roll|registration)(?: no| number)?$/.test(label(v));
    const looksLikeId = v => /^(?:\d{8}|\d{10})$/.test(v);
    const header = rows.find(r=>[...r.data.values()].some(isId));
    const rank = cols.map(c=>{
      const count = rows.filter(r=>looksLikeId(r.data.get(c))).length;
      return {c, count, named:isId(header?.data.get(c)), hits:hits.get(c)||0};
    }).sort((a,b)=>b.hits-a.hits || Number(b.named)-Number(a.named) || b.count-a.count);
    const best = rank[0], second = rank[1];
    const tied = second && best.hits===second.hits && best.named===second.named && best.count===second.count;
    const id = best && !tied && (best.hits || best.named || best.count>=2) ? best.c : 0;
    const first = rows.find(r=>roster.has(r.data.get(id)) || looksLikeId(r.data.get(id)));
    const start = first?.n || (header ? header.n+1 : 1);
    const headers = rows.filter(r=>r.n < start).slice(-8);
    const matching = pattern => cols.filter(c=>c!==id && headers.some(r=>pattern.test(label(r.data.get(c)))));
    const total = matching(/^(?:(?:grand|overall|exam|final|course) )?total(?: marks?| score| points?)?(?: out of)?$/)[0]
      || matching(/^(?:marks? obtained|obtained marks?|overall score|marks?|score|points)$/)[0];
    const grade = matching(/^grades?$/)[0] || matching(/\bgrades?\b/)[0];
    const statuses = matching(/^(?:(?:final )?exam(?:ination)? |final |attendance )?status$|^(?:final )?exam attendance$/);
    const finals = matching(/^final(?: exam(?:ination)?)?(?: marks?| score)?$/);
    const candidates = statuses.length ? statuses : finals;
    const final = candidates.length===1 ? candidates[0] : undefined;
    return {rows,cols,id,start,total,grade,final,score:best?.hits || 0};
  }

  function pickSheet(sheets, roster, grades = false) {
    const keywords = ['gradesheet','grade','final'];
    let winner=0, top=-1, bestRank=keywords.length;
    sheets.forEach((sheet,i)=>{
      const name = sheet.name.toLowerCase().replace(/[\s_-]+/g,'');
      const match = keywords.findIndex(word=>name.includes(word));
      const rank = match < 0 ? keywords.length : match;
      if (rank > bestRank) return;
      const d=scan(sheet,roster);
      const score=d.score*10 + (d.id ? 2 : 0) + ((grades ? d.grade : d.total) ? 1 : 0) + (d.final ? 1 : 0);
      if (rank < bestRank || score>top) { winner=i; top=score; bestRank=rank; }
    });
    return winner;
  }

  const note = 'Absent from final exam';
  // Round decimal strings directly so ties such as 1.005 round up to 1.01.
  const marks = new Intl.NumberFormat('en-US', {
    useGrouping: false, maximumFractionDigits: 2, roundingMode: 'halfExpand'
  });
  function plan(rows, students, idCol, markCol, start, max, overwrite, finalCol, grades = false) {
    const absenceStatus = grades ? 'Pending' : 'Absent';
    const source = new Map(), seen = new Set(), doubles = new Set();
    for (const {n,data,issues} of rows) {
      const id = data.get(idCol);
      if (n < start || !/^\d+$/.test(id)) continue;
      if (source.has(id)) doubles.add(id);
      source.set(id, {n, score:data.get(markCol) || '', final:data.get(finalCol) || '',
        scoreIssue:issues?.get(markCol), finalIssue:issues?.get(finalCol)});
    }
    for (const {id} of students) {
      if (seen.has(id)) doubles.add(id);
      seen.add(id);
    }
    const result = students.map(student => {
      const {id, old, blocked, limit} = student;
      const {n,score:raw,final,scoreIssue,finalIssue} = source.get(id) || {};
      const absent = /^(?:a|absent|abs?\.?)$/i.test(final?.trim());
      const numeric = /^(?:\d+\.?\d*|\.\d+)$/.test(raw);
      const rounded = !absent && numeric && Number(raw) <= max ? marks.format(raw) : raw;
      // Connect allows five characters. Use one decimal for a full 100.
      const grade = /^(p|pass)$/i.test(raw) ? 'P' : /^(f|fail)$/i.test(raw) ? 'F' : '';
      const score = grades ? (absent ? '' : grade || raw) : rounded === '100' && !absent && Number(raw) <= max
        ? (limit > 0 && limit < 5 ? '100' : '100.0') : rounded;
      const existing = student.comment || '';
      const comment = existing.toLowerCase().includes(note.toLowerCase()) ? existing :
        [existing,note].filter(Boolean).join(' · ');
      let reason = '';
      if (!id) reason = 'Unreadable ID';
      else if (doubles.has(id)) reason = 'Duplicate ID';
      else if (!n) reason = 'No Excel match';
      else if (blocked) reason = blocked;
      else if (finalIssue) reason = 'Final exam: ' + finalIssue;
      else if (absent) {
        if (student.status === absenceStatus && comment === existing) reason = grades ? 'Unchanged' : 'Already absent';
        else if (student.locked && student.status !== absenceStatus) reason = 'Locked';
        else if (!student.canComment || (student.commentLimit > 0 && comment.length > student.commentLimit)) reason = 'Check remarks';
        else if (old && student.status !== absenceStatus && !overwrite) reason = 'Already filled';
      }
      else if (student.status === absenceStatus || student.locked) reason = grades ? 'Pending or locked' : 'Absent or locked';
      else if (scoreIssue) reason = scoreIssue;
      else if (!score) reason = 'Blank or uncached';
      else if (grades) {
        if (!grade) reason = 'Expected Pass, Fail, P or F';
        else if (old === grade) reason = 'Unchanged';
        else if (old && !overwrite) reason = 'Already filled';
      }
      else if (!numeric) reason = 'Invalid mark';
      else if (Number(raw) > max || Number(score) > max) reason = 'Above maximum';
      else if (limit > 0 && score.length > limit) reason = 'Too many digits';
      else if (old && Number(old) === Number(score)) reason = 'Unchanged';
      else if (old && !overwrite) reason = 'Already filled';
      return {...student,n,score,final,absent,nextComment:comment,reason};
    });
    for (const [id,{n,score,final}] of source) {
      if (!seen.has(id)) result.push({id,n,score,final,reason:'No Connect match'});
    }
    return result;
  }
  return {scan,plan,pickSheet};
})();
if (typeof module !== 'undefined') module.exports = MarksMapping;
