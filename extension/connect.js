(() => {
  if (globalThis.connectMarksSync) return globalThis.connectMarksSync();
  const {scan, plan} = MarksMapping;
  const find = (root, selector) => root.querySelector(selector);
  const all = (root, selector) => [...root.querySelectorAll(selector)];
  const gradeSelector = 'mat-select[id*="non-numeric-grade"]';
  const statusSelector = 'mat-select[id*="non-numeric-status"]';
  const currentValue = (field, grades) => (grades ? field?.textContent : field?.value)?.trim() || '';
  function roster(page, grades) {
    const absenceStatus = grades ? 'Pending' : 'Absent';
    return all(page, 'input[id*="_studentName_"]').map(student => {
      const row = student.closest('formly-group');
      const field = row?.querySelector(grades ? gradeSelector : 'input[placeholder="Marks"]');
      const select = row?.querySelector(grades ? statusSelector : 'mat-select');
      const status = select?.textContent.trim();
      const remark = row?.querySelector(grades ? 'input[id*="non-numeric-remarks"]' : 'input[id*="final-remarks"]');
      const locked = !field || field.getAttribute('aria-disabled') === 'true' || field.disabled || field.readOnly;
      const id = student.value.match(/^\s*(\d+)\s*(?:-|$)/)?.[1] || '';
      let blocked = '';
      if (!field || (status !== absenceStatus && select?.getAttribute('aria-disabled') === 'true')) blocked = 'Locked';
      else if (status !== 'Present' && status !== absenceStatus) blocked = status || 'Check status';
      else {
        for (let el = student; el && el !== page; el = el.parentElement) {
          const style = getComputedStyle(el);
          if (/barred|danger|bg-red/i.test(el.className) ||
              [style.color,style.backgroundColor].some(c => {
                const [r,g,b] = c.match(/\d+/g)?.map(Number) || [];
                return r > 150 && r-g > 15 && r-b > 10;
              })) {blocked = 'Check highlighted row'; break;}
        }
      }
      return {id, name:student.value.replace(/^\s*\d+\s*-\s*/, ""), field, row, select, status, locked, comment:remark?.value.trim() || '',
        canComment:!!remark && !remark.disabled && !remark.readOnly, commentLimit:remark?.maxLength, old:currentValue(field, grades), limit:field?.maxLength, blocked};
    });
  }

  function mount(host, page, grades) {
    const absenceStatus = grades ? 'Pending' : 'Absent';
    const unit = grades ? 'grade' : 'mark';
    const action = grades ? 'Update Grades' : 'Update Marks';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
    <style>
      :host{display:block;clear:both;margin:0 0 16px;position:static}
      *{box-sizing:border-box}
      section{background:white;color:#21425b;font:14px/1.45 Roboto,Arial,sans-serif;border-radius:10px;
        padding:16px 20px;box-shadow:0 2px 12px #17304a06}
      .credit{text-align:right;font-size:13px;color:#52657a;margin:-8px 0 22px}
      .credit strong{color:#125e50;font-weight:700}
      .grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:19px 16px}
      .box{grid-column:span 2;position:relative;min-width:0}
      .wide{grid-column:span 3}
      select,input[type=number],.pick{appearance:none;width:100%;height:52px;font:inherit;font-size:15px;
        padding:0 38px 0 16px;border:1px solid #999fa5;border-radius:5px;background:white;color:#263747;
        text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
      .pick{overflow:visible;display:flex;align-items:center;cursor:pointer;gap:10px;padding-right:12px;color:#136252}
      .pick b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}
      .pick input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}
      .drop:after{content:'';position:absolute;right:17px;top:24px;border:5px solid transparent;border-top-color:#777;pointer-events:none}
      .box span{position:absolute;left:12px;top:-9px;background:white;padding:0 5px;color:#52657a;font-size:12px;z-index:1;pointer-events:none}
      select:disabled,input:disabled{opacity:.55;background:#fafbfc}
      select:focus,input:focus,.pick:focus-within{outline:2px solid #146353;outline-offset:-2px}
      .actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:16px;flex-wrap:wrap}
      .actions label{display:flex;align-items:center;gap:6px;margin-right:auto}
      input[type=checkbox]{accent-color:#146353}
      button{background:#125e50;border:0;border-radius:8px;line-height:1.4;font-family:inherit;font-size:15px;font-weight:600;
        color:white;padding:12px 23px;cursor:pointer;display:flex;align-items:center;gap:8px}
      button:disabled{opacity:.55;cursor:default}
      button:enabled:hover{background:#08483d}
      output{display:block;text-align:right;color:#506882;margin-top:6px;overflow-wrap:anywhere}
      summary{cursor:pointer;font-weight:600;color:#125e50}
      details{margin-top:14px} .scroll{max-height:300px;overflow:auto;margin-top:10px}
      table{border-collapse:collapse;width:100%;text-align:left}td,th{padding:8px;border-bottom:1px solid #e3eaf0;overflow-wrap:anywhere}
      th{position:sticky;top:0;background:#f3f6f9}td:last-child{color:#965009}tr.ready td:last-child{color:#106251}
      section{border:1px solid #dfe8ed;border-radius:18px;box-shadow:0 6px 28px #18344d09;font-family:Inter,"Segoe UI",sans-serif;color:#18324a}
      header,.foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      header{padding-bottom:11px;margin-bottom:19px;border-bottom:1px solid #e6edf1}
      h2{font-size:20px;letter-spacing:-.5px;margin:0;line-height:1.3;color:#132f46}
      .credit{margin:0 0 0 auto;font-size:14px}
      .icon{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:#dff6ef;color:#087461}
      select,input[type=number],.pick{border-color:#bfced8;border-radius:10px;font-size:14px;height:44px}
      .pick{border:1.5px dashed #419d8c;background:#f2fcf9}
      .box span{font-weight:600;color:#38566c;border-radius:5px}
      .drop:after{border:solid #587185;border-width:0 1.6px 1.6px 0;width:7px;height:7px;top:16px;transform:rotate(45deg)}
      .actions button{padding:9px 18px;font-size:14px}
      .actions{padding-top:11px;border-top:1px solid #e6edf1}
      input[type=checkbox]{width:16px;height:16px;margin:0 4px 0 0}
      button{border-radius:10px;background:#086c5d;transition:background .15s}
      button[hidden]{display:none}
      button.secondary{color:#166b61;background:#edf8f5;font-size:14px}
      button.secondary:hover{background:#d7f1ea}
      output{font-size:13px}
      section>details{margin-top:9px;padding:9px 12px;border-radius:10px;background:#f2f7fa}
      dialog{padding:0;border:0;border-radius:20px;width:min(650px,94vw);max-height:calc(100dvh - 28px);color:inherit;box-shadow:0 24px 90px #071f3850;overflow:hidden}
      dialog[open]{display:grid;grid-template-rows:auto auto minmax(0,1fr) auto}
      dialog::backdrop{background:#102c4366;backdrop-filter:blur(3px)}
      dialog header{background:#113e43;color:white;padding:14px 20px;margin:0;border:0}
      dialog h2{color:white;font-size:20px}
      dialog small{display:block;color:#bce7de;margin-top:4px;font-size:13px;overflow-wrap:anywhere}
      .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:13px 18px}
      .stats div{border-radius:12px;background:#eaf8f3;color:#116753;padding:9px 12px;font-size:13px;font-weight:600}
      .stats div:nth-child(2){background:#eef4ff;color:#325998}
      .stats div:last-child{background:#fff5e4;color:#905214}
      .stats strong{font-size:24px;display:block;line-height:1.2}
      #groups{padding:0 18px 12px;overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;grid-auto-rows:max-content}
      #groups details{border:1px solid #dce6ec;border-radius:10px;margin:0;overflow:hidden}
      #groups summary{padding:8px 12px;color:#23425a}
      #groups summary span{float:right;background:#edf3f7;padding:0 9px;border-radius:12px}
      #groups p{margin:0 15px 12px;color:#567085}
      #groups .scroll{margin:0;max-height:none;font-size:13px}
      .foot{background:#f6f9fb;padding:9px 18px;justify-content:space-between;color:#465f71;font-size:13px;flex-wrap:nowrap}
      .foot button{padding:8px 18px}
      @media(min-height:620px) and (min-width:540px){
        dialog header{padding:24px 26px}
        dialog h2{font-size:22px}
        .stats{padding:22px 24px 18px}
        .stats div{padding:14px}
        .stats strong{font-size:27px;line-height:1.25}
        #groups{padding:0 24px 25px;gap:9px}
        #groups summary{padding:13px 15px}
        .foot{padding:16px 24px}
        .foot button{padding:12px 23px}
      }
      @media(max-width:520px){.stats{padding:14px;gap:5px}.stats div{padding:9px;font-size:12px}.credit{margin:0}}
      @media(max-height:460px){
        dialog header{padding:8px 16px}
        .stats{padding:8px 16px}
        .stats div{padding:5px 8px}
        #groups{gap:4px;padding-bottom:6px}
        #groups summary{padding:5px 12px}
        .foot{padding:6px 16px}
      }
      @media(max-width:850px){.box{grid-column:span 3}section{padding:15px}.grid{gap:18px 12px}}
      @media(max-width:580px){.box{grid-column:span 6}}
    </style>
    <section aria-label="Spreadsheet ${unit}s import">
      <header><div class="icon"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M10 9v12"/></svg></div>
      <h2>Import ${unit}s</h2><div class="credit">Developed by <strong>Partho Sutra Dhor</strong></div></header>
      <div class="grid">
        <label class="box pick"><span>Spreadsheet *</span>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 16V3m-6 6 6-6 6 6M3 15v5h18v-5"/></svg>
          <b>Choose Excel, CSV, TSV or ODS</b><input type="file" accept=".xlsx,.xls,.xlsm,.xlsb,.ods,.csv,.tsv,.txt" id="file">
        </label>
        <label class="box drop"><span>Sheet *</span><select id="sheet" disabled><option>Select sheet</option></select></label>
        <label class="box"><span>First student row *</span><input type="number" min="1" max="1048576" step="1" id="start" placeholder="Auto-detect" disabled></label>
        <label class="box drop"><span>ID column *</span><select id="id" disabled><option>Select column</option></select></label>
        <label class="box drop"><span>Final exam / status</span><select id="final" disabled><option>Select column</option></select></label>
        <label class="box drop"><span>${grades ? 'Grade' : 'Total marks'} column *</span><select id="marks" disabled><option>Select column</option></select></label>
      </div>
      <div class="actions"><label><input type="checkbox" id="replace" checked> Replace existing ${unit}s</label>
        <button type="button" disabled><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10a8 8 0 1 0 0 5M20 4v6h-6"/></svg>${action}</button>
        <button type="button" class="secondary" id="report" hidden>View summary</button>
      </div>
      <output aria-live="polite"></output>
      <details hidden><summary>Preview matches</summary><div class="scroll"><table><thead><tr><th>Excel row</th><th>Student ID</th><th>Current</th><th>Final exam</th><th>${grades ? 'Grade' : 'Total'}</th><th>Action</th></tr></thead><tbody></tbody></table></div></details>
      <dialog aria-labelledby="reportTitle">
        <header><div><h2 id="reportTitle">Update summary</h2><small></small></div></header>
        <div class="stats"></div><div id="groups"></div>
        <div class="foot">Review changes in Connect before saving.<button id="close" type="button">Done</button></div>
      </dialog>
    </section>`;
    const $ = selector => find(root,selector);
    const file = $('#file'), sheet = $('#sheet'), start = $('#start'), ids = $('#id'),
      marks = $('#marks'), finalExam = $('#final'), replace = $('#replace'), update = $('button'), message = $('output');
    let snapshot, book, data, version = 0, previous, busy = false;
    const say = text => message.textContent = text;
    const total = () => page.querySelector('input[placeholder="Total marks"]') ||
      all(page,'label').find(l=>/^total marks/i.test(l.textContent.trim()))?.control;

    function columns() {
      for (const select of [ids,marks,finalExam]) {
        const prior = select.value;
        select.replaceChildren(new Option(select === finalExam ? 'Skip absence check' : 'Select column',''));
        const headers = data.rows.filter(r=>r.n < +start.value).slice(-2);
        for (const col of data.cols) {
          const name = sheetObject().getColumn(col).letter;
          const labels = [...new Set(headers.map(r=>r.data.get(col)).filter(Boolean))];
          select.add(new Option([name,...labels].join(' · ').slice(0,110), col));
        }
        select.value = data.cols.includes(+prior) ? prior : '';
      }
    }
    const sheetObject = () => book.worksheets[+sheet.value];
    function choose() {
      data = scan(sheetObject(),new Set(roster(page, grades).map(s=>s.id).filter(Boolean)));
      ids.disabled = marks.disabled = finalExam.disabled = start.disabled = false;
      start.value = data.start;
      ids.value = marks.value = finalExam.value = '';
      columns();
      ids.value = data.id || '';
      finalExam.value = data.final || '';
      marks.value = (grades ? data.grade : data.total) || '';
      preview();
    }
    file.onchange = async () => {
      const current = ++version, f = file.files[0];
      data = book = null;
      sheet.replaceChildren(new Option('Select sheet',''));
      for (const ctrl of [sheet,start,ids,marks,finalExam]) ctrl.disabled = true;
      start.value = '';
      for (const ctrl of [ids,marks,finalExam]) ctrl.replaceChildren(new Option('Select column',''));
      $('b').textContent = f?.name || 'Choose Excel, CSV, TSV or ODS';
      preview();
      if (!f) return;
      if (!MarksFormats.supports(f.name)) return say('Choose XLSX, XLS, XLSM, XLSB, ODS, CSV, TSV or delimited TXT.');
      say('Reading spreadsheet locally…');
      try {
        const loaded = await MarksFormats.read(f.name,await f.arrayBuffer(),ExcelJS,XLSX);
        if (version !== current) return;
        if (!loaded.worksheets.length) throw Error();
        book = loaded;
        sheet.replaceChildren(...book.worksheets.map((s,i)=>new Option(s.name,i)));
        sheet.selectedIndex = MarksMapping.pickSheet(book.worksheets,new Set(roster(page, grades).map(s=>s.id).filter(Boolean)), grades);
        sheet.disabled = false;
        choose();
      } catch {
        if (version === current) say('Cannot read this file. Try an unencrypted workbook or UTF-8 CSV.');
      }
    };

    function preview() {
      update.disabled = true;
      $('details').hidden = true;
      $('tbody').replaceChildren();
      previous = null;
      snapshot = null;
      $('#report').hidden = true;
      if (!data) return say('Choose a spreadsheet to match student IDs.');
      if (!start.value || !start.validity.valid) return say('Enter a valid first student row.');
      if (!ids.value || !marks.value || ids.value === marks.value || ids.value === finalExam.value || (grades && marks.value === finalExam.value)) return say('Choose separate columns for ID, '+unit+' and optional final exam.');
      const raw = grades ? '' : total()?.value.trim() || '';
      const max = 100;
      const students = roster(page, grades);
      const results = plan(data.rows,students,+ids.value,+marks.value,+start.value,max,replace.checked,+finalExam.value,grades);
      snapshot = results;
      const ready = results.filter(x=>!x.reason);
      for (const item of results) {
        const tr = $('tbody').insertRow();
        if (!item.reason) tr.className='ready';
        for (const v of [item.n,item.id,item.old,item.final,item.score,item.reason || (item.absent?absenceStatus+' · Absent from final exam':item.old?'Replace':'Fill')])
          tr.insertCell().textContent = String(v || '—').slice(0,100);
      }
      $('details').hidden = false;
      $('summary').textContent = 'Preview matches · ' + ready.length + ' ready (' + ready.filter(x=>x.absent).length + ' absent) · ' + (results.length-ready.length) + ' skipped';
      const hint = grades ? (finalExam.value ? 'Final exam absences become Pending. ' : '') :
        Number(raw) === max ? '' : 'Total marks will be set to 100. ';
      say(hint + (finalExam.value ? '' : 'Absence check off. ') + 'Review before saving in Connect.');
      const changeTotal = !grades && Number(raw) !== max && results.some(r=>r.id && r.n && r.row);
      update.disabled = busy || (!ready.length && !changeTotal);
      if (!ready.length && results.length) {
        $('#report').hidden = false;
        $('#report').onclick = () => report(results,[],false);
      }
      previous = (changeTotal ? 'total:'+raw+'|' : '') + JSON.stringify(ready.map(r=>[r.id,r.score,r.old,r.status,r.absent,r.comment]));
      return ready;
    }
    sheet.onchange = choose;
    start.oninput = () => { columns(); preview(); };
    ids.onchange = finalExam.onchange = marks.onchange = replace.onchange = preview;
    const refresh = e => {if (!busy && data && e.target.matches('input')) preview();};
    page.addEventListener('change',refresh);
    function write(field,v) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,v);
      for (const name of ['input','change','blur']) field.dispatchEvent(new Event(name,{bubbles:name!=='blur'}));
    }
    const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
    const animations = new Set();
    const fills = new Set();
    let fillSheet;
    const marker = 'data-connect-marks-entry-filled';
    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function follow(field, first) {
      const bounds = field.getBoundingClientRect();
      if (first || bounds.bottom > innerHeight * .72 || bounds.top < innerHeight * .18) {
        field.scrollIntoView({block:'center',inline:'nearest',behavior:first || reducedMotion() ? 'instant' : 'smooth'});
      }
    }
    function animateField(target, frames, duration, easing) {
      const animation = target.animate(frames,{duration,easing});
      animations.add(animation);
      animation.onfinish = animation.oncancel = () => animations.delete(animation);
    }
    function highlight(field) {
      const target = field.closest('.mat-mdc-text-field-wrapper, .mat-form-field-flex') || field;
      if (!host.isConnected || !page.contains(target) || fills.has(target)) return;
      // Leave Connect's inline styles, validation and warning colors in control.
      if (!fillSheet) {
        fillSheet = new CSSStyleSheet();
        const warning = ':is([aria-invalid="true"],:invalid,.ng-invalid,.mat-form-field-invalid,.mdc-text-field--invalid,.mat-mdc-select-invalid,.barred,.danger,.bg-red)';
        fillSheet.replaceSync(`
          :where(app-final,app-non-numeric) [${marker}]:where(
            :not(${warning}):not(:has(${warning})):not(mat-form-field${warning} *):not(formly-group:is(.barred,.danger,.bg-red) *)
          ) { background-color:#fff4c2; }
        `);
        document.adoptedStyleSheets.push(fillSheet);
      }
      target.setAttribute(marker,'');
      fills.add(target);
    }
    function revealRemark(field, prefix) {
      if (reducedMotion()) return;
      const style = getComputedStyle(field);
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = style.fontSize+' '+style.fontFamily;
      const start = Math.max(0,ctx.measureText(prefix).width + parseFloat(style.paddingLeft) - field.scrollLeft);
      const end = Math.min(field.clientWidth,ctx.measureText(field.value).width + parseFloat(style.paddingLeft) + 3);
      animateField(field,[start,end].map(x=>({clipPath:'inset(0 calc(100% - '+x+'px) 0 0)'})),
        520,'steps('+Math.max(1,field.value.length-prefix.length)+',end)');
    }
    async function waitFor(check) {
      for (let i=0;i<50 && host.isConnected;i++) {
        const result = check();
        if (result) return result;
        await pause(40);
      }
      throw Error('Connect did not confirm the change');
    }
    const statusFor = row => row.querySelector(grades ? statusSelector : 'mat-select')?.textContent.trim();
    const remarkFor = row => row.querySelector(grades ? 'input[id*="non-numeric-remarks"]' : 'input[id*="final-remarks"]');
    const sameStudent = item => host.isConnected && item.row.isConnected &&
      item.row.querySelector('input[id*="_studentName_"]')?.value.trim().split(/\s*-/)[0] === item.id;
    async function chooseOption(item, select, value) {
      select.click();
      const findOption = ()=>{
        const panel = document.getElementById(select.getAttribute('aria-controls'));
        return panel && all(panel,'mat-option').find(o=>o.textContent.trim() === value &&
          o.getAttribute('aria-disabled') !== 'true');
      };
      const option = await waitFor(findOption);
      if (item.absent) {
        await pause(350);
        if (findOption() !== option || remarkFor(item.row)?.value.trim() !== item.comment)
          throw Error('Status or remarks changed');
      }
      if (!sameStudent(item) || !select.isConnected || statusFor(item.row) !== item.status ||
          currentValue(item.field, grades) !== item.old) throw Error('Roster changed');
      option.click();
      await waitFor(()=>select.textContent.trim() === value);
    }
    const absenceConfirmed = row => statusFor(row) === absenceStatus &&
      (grades || row.querySelector('input[placeholder="Marks"]')?.disabled);
    async function setAbsent(item) {
      const {row, select, nextComment} = item;
      if (remarkFor(row)?.value.trim() !== item.comment) throw Error('Remarks changed');
      follow(select,true);
      if (item.status !== absenceStatus) await chooseOption(item, select, absenceStatus);
      await waitFor(()=>absenceConfirmed(row));
      if (item.status !== absenceStatus) highlight(select);
      await pause(350);
      if (!absenceConfirmed(row)) throw Error('Status changed');
      const remark = remarkFor(row);
      if (!sameStudent(item) || !remark || remark.disabled || remark.readOnly ||
          (remark.value.trim() && remark.value.trim() !== item.comment && remark.value.trim() !== nextComment))
        throw Error('Review remarks');
      if (remark.value.trim() !== nextComment) {
        write(remark,nextComment);
        highlight(remark);
        revealRemark(remark,item.comment);
        await pause(520);
      }
      await waitFor(()=>remarkFor(row)?.value.trim() === nextComment);
    }
    function verifiedRow(item) {
      if (!sameStudent(item)) return false;
      if (item.absent) return absenceConfirmed(item.row) &&
        remarkFor(item.row)?.value.trim() === item.nextComment;
      if (grades) return statusFor(item.row) === 'Present' &&
        currentValue(item.row.querySelector(gradeSelector), true) === item.score;
      return item.field.isConnected && item.field.value && Number(item.field.value)===Number(item.score) &&
        item.field.getAttribute('aria-invalid')!=='true';
    }
    const modal = $('dialog');
    $('#close').onclick = () => modal.close();
    function report(results, checked, interrupted) {
      const names = data.rows.filter(r=>r.n < +start.value).slice(-6);
      const candidates = data.cols.filter(c=>names.some(r=>/^(student[ _]+name|name|full name|name of student)$/i.test(r.data.get(c))));
      const byRow = new Map(data.rows.map(r=>[r.n,r.data.get(candidates[0])]));
      const excel = [], connect = [], review = [], absent = [];
      const done = new Set(checked);
      for (const item of results) {
        if (done.has(item) || ['Unchanged','Already absent'].includes(item.reason)) {
          if (item.absent) absent.push(item);
          continue;
        }
        if (item.reason === 'No Connect match') excel.push(item);
        else if (item.id && !item.n) connect.push(item);
        else review.push(item);
      }
      const absences = checked.filter(r=>r.absent).length;
      $('#reportTitle').textContent = interrupted ? 'Update interrupted' : 'Update summary';
      $('dialog small').textContent = sheetObject().name+' · '+results.filter(r=>r.row).length+' Connect students · Unsaved';
      $('.stats').replaceChildren();
      $('#groups').replaceChildren();
      function add(parent,tag,text) {
        const el = document.createElement(tag);
        el.textContent = text;
        parent.append(el);
        return el;
      }
      for (const [label,count] of [[grades ? 'Grades entered' : 'Marks entered',checked.length-absences],[grades ? 'Marked pending' : 'Marked absent',absences],['Unmatched',excel.length+connect.length]]) {
        const tile = add($('.stats'),'div','');
        add(tile,'strong',count);
        tile.append(label);
      }
      for (const [label,list] of [['Not found in Sheet',connect],['Not found in Connect',excel],['Absent from Final Exam',absent],['Need to Review',review]]) {
        const group = add($('#groups'),'details','');
        add(add(group,'summary',label),'span',list.length);
        if (!list.length) {add(group,'p','No students in this group.');continue;}
        const wrap = add(group,'div','');
        wrap.className = 'scroll';
        const table = add(wrap,'table','');
        const head = table.createTHead().insertRow();
        for (const title of ['Student ID','Name',...(list===connect?[]:[list===review?'Reason':'Sheet row'])]) add(head,'th',title);
        const body = table.createTBody();
        for (const item of list) {
          const row = body.insertRow();
          const name = item.name || (candidates.length===1 && byRow.get(item.n));
          for (const v of [item.id,name,...(list===connect?[]:[list===review?(item.reason || 'Update unverified'):item.n])])
            row.insertCell().textContent = v || '—';
        }
      }
      $('#report').hidden = false;
      $('#report').onclick = () => modal.showModal();
      if (!modal.open) modal.showModal();
    }
    $('#report').onclick = () => modal.showModal();
    update.onclick = async () => {
      if (busy) return;
      const before = previous, ready = preview();
      if (!ready || update.disabled) return;
      if (before !== previous) return say('The form changed. Review the refreshed preview and click '+action+' again.');
      busy = true;
      update.disabled = true;
      const controls = all(root,'input,select');
      controls.forEach(c=>c.disabled=true);
      const original = snapshot;
      const path = location.pathname;
      const current = () => host.isConnected && location.pathname === path;
      let count=0;
      try {
        const maximum = grades ? null : total();
        if (!grades && Number(maximum?.value) !== 100) {
          if (maximum && !maximum.disabled && !maximum.readOnly) {
            write(maximum,'100');
            await pause(100);
          }
          if (!host.isConnected || Number(total()?.value) !== 100 || total()?.getAttribute('aria-invalid') === 'true') {
            preview();
            say('Could not verify Total marks. Set it to 100 and try again. No student marks were entered.');
            return;
          }
          highlight(total());
        }
        for (const item of ready) {
          if (!current()) return;
          const {field,score,old,select,status} = item;
          if (!sameStudent(item) || !field.isConnected || currentValue(field, grades) !== old ||
              select.textContent.trim() !== status) break;
          const started = performance.now();
          if (item.absent) {
            await setAbsent(item);
          } else if (field.disabled || field.readOnly || field.getAttribute('aria-disabled') === 'true') {
            break;
          } else if (grades) {
            await chooseOption(item,field,score);
          } else {
            write(field,score);
            if (!field.value || Number(field.value)!==Number(score)) { write(field,old); break; }
          }
          count++;
          if (!current()) return;
          say('Updating '+unit+'s… '+count+' of '+ready.length);
          if (!item.absent) {
            follow(field,count===1);
            highlight(field);
          }
          await pause(Math.max(0,100-(performance.now()-started)));
        }
        await pause(count ? 1000 : 250);
        if (!current()) return;
        const checked = ready.slice(0,count).filter(verifiedRow);
        const absentCount = checked.filter(r=>r.absent).length;
        preview();
        say((checked.length-absentCount)+' '+unit+(checked.length-absentCount===1?' and ':'s and ')+absentCount+(absentCount===1?' absence':' absences')+' verified. '+
          (checked.length!==ready.length?'Check rejected or unfilled rows. ':'')+'Save manually in Connect.');
        report(original,checked,checked.length !== ready.length);
      } catch {
        if (!current()) return;
        preview();
        if (host.isConnected) report(original,ready.slice(0,count).filter(verifiedRow),true);
        say('Stopped at ID '+ready[count]?.id+'. Check status, remarks and '+unit+'s before retrying. Nothing was submitted.');
      }
      finally {busy=false;controls.forEach(c=>c.disabled=false);update.disabled=!previous || previous==="[]";}
    };
    preview();
    let waiting = false;
    return {
      setReady(ready) {
        if (ready === !waiting || busy) return;
        waiting = !ready;
        file.disabled = waiting;
        if (waiting) {
          update.disabled = true;
          say('Waiting for the student roster…');
        } else preview();
      },
      cleanup() {
        version++;
        for (const animation of animations) animation.cancel();
        animations.clear();
        for (const target of fills) target.removeAttribute(marker);
        const index = fillSheet ? document.adoptedStyleSheets.indexOf(fillSheet) : -1;
        if (index >= 0) document.adoptedStyleSheets.splice(index,1);
        fills.clear();
        page.removeEventListener('change',refresh);
      }
    };
  }

  const entryRoute = /^\/app\/exam-controller\/mark-entry\/(?:final|non-numeric)\/[^/]+\/[^/]+\/?$/;
  let active, retry;
  const observer = new MutationObserver(sync);
  function unmount() {
    if (!active) return;
    active.cleanup();
    active.host.remove();
    active = null;
  }
  function sync() {
    clearTimeout(retry);
    if (extensionId && !globalThis.chrome?.runtime?.id) return;
    if (!entryRoute.test(location.pathname)) {
      unmount();
      return;
    }
    const grades = location.pathname.includes('/mark-entry/non-numeric/');
    const pages = all(document, grades ? 'app-non-numeric' : 'app-final');
    const page = pages.find(el => el.querySelector('app-toolbar h1')?.getClientRects().length) || pages.at(-1);
    const toolbar = page?.querySelector('app-toolbar');
    const title = toolbar?.querySelector('h1')?.textContent.trim();
    const key = location.pathname + title;
    if (active && (active.key !== key || !active.host.isConnected || active.page !== page || active.toolbar !== toolbar)) {
      unmount();
    }
    if (!title) return;
    if (!active) {
      // A previous extension version can leave its DOM behind after an update.
      const stale = document.getElementById('connect-marks-import');
      if (stale && (!extensionId || stale.dataset.owner !== extensionId)) return;
      stale?.remove();
      const host = document.createElement('div');
      host.id = 'connect-marks-import';
      if (extensionId) host.dataset.owner = extensionId;
      const controller = mount(host,page,grades);
      toolbar.after(host);
      active = {page,toolbar,host,key,...controller};
    }
    // Angular can assign input.value after inserting the element without a DOM mutation.
    const student = page.querySelector('input[id*="_studentName_"]');
    const ready = !!student?.value.trim();
    active.setReady(ready);
    if (student && !ready) retry = setTimeout(sync, 300);
  }
  const extensionId = globalThis.chrome?.runtime?.id;
  let lastPath;
  function routeChanged() {
    lastPath = location.pathname;
    observer.disconnect();
    if (entryRoute.test(location.pathname)) {
      observer.observe(document.documentElement, {
        subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['id']
      });
    }
    sync();
  }
  // Connect switches views within a single document, including from the portal root.
  window.navigation?.addEventListener('currententrychange', routeChanged);
  window.addEventListener('popstate', routeChanged);
  window.addEventListener('pageshow', routeChanged);
  // Catch history updates that do not reach the content script's Navigation listener.
  const timer = setInterval(() => {
    if (extensionId && !globalThis.chrome?.runtime?.id) {
      clearInterval(timer);
      clearTimeout(retry);
      observer.disconnect();
      window.navigation?.removeEventListener('currententrychange', routeChanged);
      window.removeEventListener('popstate', routeChanged);
      window.removeEventListener('pageshow', routeChanged);
      unmount();
      return;
    }
    if (lastPath !== location.pathname) routeChanged();
    else if (entryRoute.test(lastPath) && !active?.host.isConnected) sync();
  }, 750);
  globalThis.connectMarksSync = routeChanged;
  routeChanged();
})();



