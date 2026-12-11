/**
 * Generador del Excel "CONTROL ASISTENCIA / HORAS EXTRAS".
 * ---------------------------------------------------------------------------
 * Reproduce el formato de "HORAS EXTRAS NOVIEMBRE 2026.xlsx":
 *  - una hoja por mes (el administrador elige el rango de meses),
 *  - un bloque por persona con logo, título, tabla diaria, totales,
 *    "RECIBÍ CONFORME", nombre y cédula,
 *  - las mismas columnas y fórmulas (T.Trabajado, Favor Empleado, Favor Empresa),
 *  - panel de valoración a la derecha (valor hora, 50 %, 100 %, total).
 *
 * Funciona en el navegador (ExcelJS global) y en Node (para pruebas).
 * ---------------------------------------------------------------------------
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AsistenciaExcel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FONT = 'Goldplay Medium';
  const FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6DCE4' } }; // tema "Texto 2, más claro 80 %"
  const YELLOW = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
  const THIN = { style: 'thin' };
  const MED = { style: 'medium' };
  const ALL_THIN = { left: THIN, right: THIN, top: THIN, bottom: THIN };
  const ALL_MED = { left: MED, right: MED, top: MED, bottom: MED };
  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

  // Formatos de número idénticos al modelo.
  const NF = {
    date: '[$-300A]dddd\\,\\ mmmm\\ dd\\,\\ yyyy',
    inout: '[h]:mm:ss',
    lunch: 'h:mm:ss',
    hm: 'h:mm',
    total: '[h]:mm:ss',
    pct: '0%',
    money: '"$"#,##0.00',
  };

  const DEFAULTS = {
    salary: 482, // sueldo base (SBU) usado en el modelo: 482 / 240
    monthlyHours: 240,
    ordinaryHours: 8, // "Horas de Ley" por día laborable
    lunchStart: 12 * 60,
    lunchEnd: 13 * 60,
    lunchLabel: '1:00',
  };

  const POLICY = [
    ['POLITICA DE ASISTENCIA', 'title'],
    ['SANCIONES Y MEDIDAS DISCIPLINARIAS: ', 'title'],
    ['Amparado en el CODIGO DE TRABAJO, el empleador tiene la potestad de aplicar medidas disciplinarias detalladas a continuación:', 'p11', 'M8:T8'],
    ['Dependiendo de la gravedad o reincidencia, podrán aplicarse las siguientes medidas:', 'p11', 'M9:T9'],
    ['-       Primer atraso: Se realizará una llamada de atención y se dejará constancia en el registro de asistencia.', 'p10', 'M10:U10'],
    ['-       Segundo atraso: Se realizará una segunda llamada de atención y se dejará constancia de la reincidencia en el registro correspondiente.', 'p10'],
    ['-       Tercer atraso dentro del mismo mes: Se aplicará una multa equivalente al diez por ciento (10%) de la remuneración', 'p10', 'M12:V12'],
    ['-       Cuarto Atraso: Inicio del procedimiento legal correspondiente, incluyendo el trámite de Visto Bueno por concepto de incumplimiento de las órdenes dadas por el empleador.', 'p10'],
  ];

  // ---------------------------------------------------------------- utilidades
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dow = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  const hhmmToMin = (s) => {
    if (!s) return null;
    const [h, m] = String(s).split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
  };
  const frac = (min) => min / 1440;
  const round6 = (n) => Math.round(n * 1e6) / 1e6;

  /** Domingo de Pascua (algoritmo gregoriano anónimo). */
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(y, month - 1, day));
  }

  /** Feriados nacionales de Ecuador (fechas "YYYY-MM-DD"). */
  function ecuadorHolidays(y) {
    const set = new Set([
      ymd(y, 1, 1), ymd(y, 5, 1), ymd(y, 5, 24), ymd(y, 8, 10),
      ymd(y, 10, 9), ymd(y, 11, 2), ymd(y, 11, 3), ymd(y, 12, 25),
    ]);
    const e = easter(y);
    for (const off of [-48, -47, -2]) { // Carnaval (lunes y martes) y Viernes Santo
      const d = new Date(e.getTime() + off * 86400000);
      set.add(ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
    }
    return set;
  }

  /** Minutos de almuerzo que cruza la jornada (misma regla del motor de cálculo). */
  function lunchMinutes(e, x) {
    return Math.max(0, Math.min(x, DEFAULTS.lunchEnd) - Math.max(e, DEFAULTS.lunchStart));
  }

  const colLetter = (n) => { let s = ''; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };

  function style(cell, o) {
    if (o.font) cell.font = Object.assign({ name: FONT }, o.font);
    if (o.fill) cell.fill = o.fill;
    if (o.border) cell.border = o.border;
    if (o.align) cell.alignment = o.align;
    if (o.nf) cell.numFmt = o.nf;
  }

  // ------------------------------------------------------------- hoja de un mes
  /**
   * @param ws   hoja ExcelJS
   * @param opt  { year, month, people:[{name,cedula,days:{'YYYY-MM-DD':{entry,exit,status}}}],
   *               holidays:Set<string>, salary, monthlyHours, today:'YYYY-MM-DD', logoId }
   * @returns resumen por persona (para pruebas y para el mensaje final)
   */
  function buildMonthSheet(ws, opt) {
    const { year, month, people, holidays, logoId } = opt;
    const salary = opt.salary ?? DEFAULTS.salary;
    const monthlyHours = opt.monthlyHours ?? DEFAULTS.monthlyHours;
    const today = opt.today || '0000-00-00';
    const N = daysInMonth(year, month);
    const title = `CONTROL ASISTENCIA\nMES DE ${MESES[month - 1]} DE ${year}`;
    const summary = [];

    ws.properties.tabColor = { argb: 'FFFFC000' };
    ws.properties.defaultRowHeight = 10.9;
    const widths = { A: 23.57, B: 42.43, C: 16.71, D: 16.14, E: 12.29, F: 14.29, G: 14.29, H: 14.57, I: 27.14, J: 21.86, K: 31.57, L: 29.14, M: 24.43, N: 11.43 };
    Object.entries(widths).forEach(([k, w]) => { ws.getColumn(k).width = w; });
    ws.pageSetup = {
      paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: 0, right: 0, top: 0, bottom: 0, header: 0.315, footer: 0.315 },
    };
    ws.getRow(1).height = 21;

    let t = 2; // fila del título del bloque actual
    people.forEach((p, idx) => {
      // ---------- título (A:K, 3 filas) con logo
      ws.getRow(t).height = 31.15;
      ws.getRow(t + 1).height = 17.45;
      ws.getRow(t + 2).height = 48;
      ws.mergeCells(t, 1, t + 2, 11);
      const tc = ws.getCell(t, 1);
      tc.value = title;
      style(tc, { font: { size: 20, bold: true }, align: { horizontal: 'center', vertical: 'middle', wrapText: true } });
      for (let r = t; r <= t + 2; r++) {
        for (let c = 1; c <= 11; c++) {
          ws.getCell(r, c).border = {
            top: r === t ? MED : undefined, bottom: r === t + 2 ? MED : undefined,
            left: c === 1 ? MED : undefined, right: c === 11 ? MED : undefined,
          };
        }
      }
      if (logoId !== undefined) {
        ws.addImage(logoId, { tl: { col: 0.08, row: t - 1 + 0.12 }, ext: { width: 225, height: 80 } });
      }

      // ---------- encabezado de columnas
      const h = t + 3;
      ws.getRow(h).height = 32.45;
      ['Nombre', 'Día', 'Registro de Entrada', 'Registro de Salida', 'Almuerzo', 'Horas de Ley', 'DSCTO INICIO JORNADA', 'T.Trabajado', 'Favor Empleado', 'Favor Empresa', 'Observaciones']
        .forEach((txt, i) => {
          const c = ws.getCell(h, i + 1);
          c.value = txt;
          style(c, { font: { size: 9, bold: true }, align: { horizontal: 'center', vertical: 'middle', wrapText: true }, border: { left: THIN, right: THIN, bottom: THIN, top: THIN } });
        });

      // ---------- filas diarias
      const first = h + 1, last = h + N;
      let workedDays = 0, h50 = 0, h100 = 0, favE = 0, favC = 0;
      for (let d = 1; d <= N; d++) {
        const r = h + d;
        const date = ymd(year, month, d);
        const wd = dow(year, month, d);
        const weekend = wd === 0 || wd === 6;
        const isHoliday = holidays.has(date);
        const rec = p.days[date];
        const e = rec ? hhmmToMin(rec.entry) : null;
        const x = rec ? hhmmToMin(rec.exit) : null;
        const hasBoth = e !== null && x !== null && x >= e;
        ws.getRow(r).height = 21.6;

        // A: nombre / B: fecha
        const a = ws.getCell(r, 1);
        a.value = p.name;
        style(a, { font: { size: 11, bold: true }, align: { horizontal: 'left', vertical: 'middle' }, border: ALL_THIN });
        const b = ws.getCell(r, 2);
        b.value = new Date(Date.UTC(year, month - 1, d));
        style(b, { font: { size: 11, bold: true }, align: { horizontal: 'left', vertical: 'middle' }, border: ALL_THIN, nf: NF.date });

        // observación automática (editable por el administrador)
        let obs = null;
        if (isHoliday) obs = 'FERIADO';
        else if (rec && e !== null && x === null) obs = 'SIN MARCA DE SALIDA';
        else if (rec && e === null && x !== null) obs = 'SIN MARCA DE ENTRADA';
        else if (!rec && !weekend && date < today) obs = 'NO ASISTE A TRABAJAR';

        const lunchMin = hasBoth ? lunchMinutes(e, x) : null;
        const ordinary = hasBoth && !weekend && !isHoliday ? DEFAULTS.ordinaryHours / 24 : null;
        const H = hasBoth ? Math.max(0, frac(x - e - lunchMin)) : null;

        // C entrada, D salida, E almuerzo
        const cC = ws.getCell(r, 3), cD = ws.getCell(r, 4), cE = ws.getCell(r, 5), cF = ws.getCell(r, 6), cG = ws.getCell(r, 7);
        cC.value = e !== null ? frac(e) : null;
        cD.value = x !== null ? frac(x) : null;
        cE.value = hasBoth ? frac(lunchMin) : null;
        cG.value = null; // descuento manual del administrador
        // F: horas de ley (fórmula editable; vacío en fines de semana y feriados)
        cF.value = {
          formula: `IF(AND(ISNUMBER(C${r}),ISNUMBER(D${r}),WEEKDAY(B${r},2)<6,K${r}<>"FERIADO"),TIME(${DEFAULTS.ordinaryHours},0,0),"")`,
          result: ordinary === null ? '' : ordinary,
        };
        // H, I, J: mismas fórmulas del modelo, protegidas para filas vacías
        const cH = ws.getCell(r, 8), cI = ws.getCell(r, 9), cJ = ws.getCell(r, 10), cK = ws.getCell(r, 11);
        cH.value = {
          formula: `IF(AND(ISNUMBER(C${r}),ISNUMBER(D${r})),MAX(0,D${r}-C${r}-E${r}),"")`,
          result: H === null ? '' : H,
        };
        const net = H !== null && ordinary !== null ? H - ordinary : null; // G es manual (vacío al generar)
        const netMin = net === null ? 0 : Math.round(net * 1440);
        cI.value = {
          formula: `IF(AND(ISNUMBER(H${r}),ISNUMBER(F${r})),IF(ROUND((H${r}-F${r}-G${r})*1440,0)>0,H${r}-F${r}-G${r},""),"")`,
          result: net !== null && netMin > 0 ? net : '',
        };
        cJ.value = {
          formula: `IF(AND(ISNUMBER(H${r}),ISNUMBER(F${r})),IF(ROUND((F${r}+G${r}-H${r})*1440,0)>0,F${r}+G${r}-H${r},""),"")`,
          result: net !== null && netMin < 0 ? -net : '',
        };
        cK.value = obs;
        for (const [cell, nf, wrap] of [[cC, NF.inout, true], [cD, NF.inout, true], [cE, NF.lunch], [cF, NF.hm], [cG, NF.lunch], [cH, NF.hm], [cI, NF.hm], [cJ, NF.hm], [cK, NF.hm]]) {
          style(cell, { font: { size: 9 }, fill: FILL, border: ALL_THIN, nf, align: { horizontal: 'center', vertical: 'middle', wrapText: !!wrap } });
        }

        // acumulados para el resumen (misma lógica que las fórmulas)
        if (hasBoth) {
          workedDays++;
          if (ordinary === null) h100 += H; // fin de semana o feriado trabajado → 100 %
          else if (netMin > 0) favE += net;
          else if (netMin < 0) favC += -net;
        }
      }

      // ---------- totales (misma disposición que el modelo)
      const r1 = last + 1;
      ws.getRow(r1).height = 14.45;
      ws.getRow(r1 + 1).height = 14.45;
      for (let k = 2; k <= 4; k++) ws.getRow(r1 + k).height = 13.15;
      for (let k = 5; k <= 6; k++) ws.getRow(r1 + k).height = 12.6;
      const net50 = Math.max(0, favE - favC);
      const netCo = Math.max(0, favC - favE);
      const sF = (col) => `SUM(${col}${first}:${col}${last})`;
      const tot = (cell, formula, result, o) => {
        cell.value = { formula, result };
        style(cell, o);
      };
      tot(ws.getCell(r1, 9), sF('I'), favE, { font: { size: 8 }, nf: NF.total, align: { horizontal: 'center' }, border: { left: MED, bottom: MED } });
      tot(ws.getCell(r1, 10), sF('J'), favC, { font: { size: 8 }, nf: NF.total, align: { horizontal: 'center' }, border: { left: MED, bottom: MED } });
      tot(ws.getCell(r1 + 1, 9), `MAX(0,I${r1}-J${r1})`, net50, { font: { size: 8, bold: true }, fill: FILL, nf: NF.total, align: { horizontal: 'center' }, border: ALL_MED });
      const j37 = ws.getCell(r1 + 1, 10);
      j37.value = 0.5;
      style(j37, { font: { size: 8 }, nf: NF.pct, border: ALL_MED });
      tot(ws.getCell(r1 + 2, 9), `MAX(0,J${r1}-I${r1})`, netCo, { font: { size: 8 }, nf: NF.total, align: { horizontal: 'center' }, border: ALL_THIN });
      const sumH100 = `SUM(H${first}:H${last})-SUMIF(F${first}:F${last},">0",H${first}:H${last})`;
      tot(ws.getCell(r1 + 3, 9), sumH100, h100, { font: { size: 8, bold: true }, fill: FILL, nf: NF.total, align: { horizontal: 'center' }, border: { left: MED, right: THIN, top: MED, bottom: MED } });
      const j39 = ws.getCell(r1 + 3, 10);
      j39.value = 1;
      style(j39, { font: { size: 8, bold: true }, nf: NF.pct, border: { left: THIN, right: MED, top: MED, bottom: MED } });
      // rótulos (el modelo no los traía; ayudan a leer los totales)
      const lab = (r, text) => { const c = ws.getCell(r, 8); c.value = text; style(c, { font: { size: 8, bold: true }, align: { horizontal: 'right', vertical: 'middle' } }); };
      lab(r1, 'TOTALES');
      lab(r1 + 1, 'SALDO A FAVOR EMPLEADO (50%)');
      lab(r1 + 2, 'SALDO A FAVOR EMPRESA');
      lab(r1 + 3, 'FINES DE SEMANA / FERIADOS (100%)');

      // RECIBÍ CONFORME / nombre / CI
      const rc = ws.getCell(r1 + 2, 1);
      rc.value = 'RECIBÍ CONFORME:';
      style(rc, { font: { size: 9, bold: true } });
      const nm = ws.getCell(r1 + 7, 1); nm.value = p.name; style(nm, { font: { size: 9, bold: true } });
      const ci = ws.getCell(r1 + 8, 1); ci.value = `CI: ${p.cedula || ''}`; style(ci, { font: { size: 9, bold: true }, align: { horizontal: 'left' } });
      for (let k = 7; k <= 8; k++) ws.getRow(r1 + k).height = 12.6;

      // ---------- panel de valoración (columnas M:N)
      const rate = salary / monthlyHours;
      const v50 = rate * (1 + 0.5), v100 = rate * (1 + 1);
      const pay50 = net50 * 24 * v50, pay100 = h100 * 24 * v100;
      const panel = [
        ['SUELDO BASE (SBU)', salary, null, NF.money, true],
        ['HORAS MENSUALES', monthlyHours, null, '0', true],
        ['VALOR HORA (sueldo ÷ horas)', `N${r1}/N${r1 + 1}`, rate, NF.money],
        ['VALOR HORA EXTRA 50% (×1.5)', `N${r1 + 2}*(1+J${r1 + 1})`, v50, NF.money],
        ['VALOR HORA EXTRA 100% (×2)', `N${r1 + 2}*(1+J${r1 + 3})`, v100, NF.money],
        ['TOTAL HORAS AL 50%', `I${r1 + 1}*24*N${r1 + 3}`, pay50, NF.money],
        ['TOTAL HORAS AL 100%', `I${r1 + 3}*24*N${r1 + 4}`, pay100, NF.money],
        ['TOTAL A PAGAR', `N${r1 + 5}+N${r1 + 6}`, pay50 + pay100, NF.money, false, true],
      ];
      panel.forEach(([label, f, res, nf, input, strong], i) => {
        const rr = r1 + i;
        const lc = ws.getCell(rr, 13), vc = ws.getCell(rr, 14);
        lc.value = label;
        style(lc, { font: { size: 8, bold: !!strong }, border: ALL_THIN });
        if (input) vc.value = f; else vc.value = { formula: f, result: res };
        style(vc, { font: { size: 8, bold: !!strong }, nf, fill: input ? FILL : undefined, border: ALL_THIN, align: { horizontal: 'right' } });
      });

      // ---------- política de asistencia (una vez por hoja, a la derecha del primer bloque)
      if (idx === 0) {
        POLICY.forEach(([text, kind, merge], i) => {
          const rr = h + 1 + i;
          const c = ws.getCell(rr, 13);
          c.value = text;
          if (kind === 'title') style(c, { font: { size: 12, bold: true, color: { argb: 'FF0A2E3A' } }, fill: YELLOW, align: { vertical: 'middle' } });
          else style(c, { font: { size: kind === 'p11' ? 11 : 10, color: { argb: 'FF0A2E3A' } }, align: { horizontal: 'left', vertical: 'middle' } });
          if (merge) ws.mergeCells(merge.replace(/\d+/g, String(rr)));
        });
      }

      summary.push({ name: p.name, workedDays, favE, favC, net50, h100, pay: pay50 + pay100 });

      // salto de página entre personas
      const next = r1 + 14;
      if (idx < people.length - 1) ws.getRow(next - 1).addPageBreak();
      t = next;
    });
    return summary;
  }

  // ------------------------------------------------------------- libro completo
  /**
   * @param ExcelJS  librería
   * @param cfg { months:[{year,month}], people:[{name,cedula,role,days:{[ymd]:{entry,exit,status}}}],
   *              extraHolidays:string[], salary, monthlyHours, today, logo:ArrayBuffer|Buffer|null }
   */
  function buildWorkbook(ExcelJS, cfg) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Asistencia Inteligente';
    wb.created = new Date();
    wb.calcProperties = { fullCalcOnLoad: true };
    let logoId;
    if (cfg.logo) logoId = wb.addImage({ buffer: cfg.logo, extension: 'png' });
    const extra = new Set(cfg.extraHolidays || []);
    const out = [];
    for (const { year, month } of cfg.months) {
      const holidays = new Set([...ecuadorHolidays(year), ...extra]);
      const ws = wb.addWorksheet(`${MESES[month - 1]} ${year}`, { views: [{ showGridLines: true }] });
      const prefix = ymd(year, month, 1).slice(0, 7);
      // Una persona aparece si es empleado, o si es administrador con marcas en el mes.
      const people = cfg.people.filter((p) => p.role !== 'ADMIN' || Object.keys(p.days).some((k) => k.startsWith(prefix)));
      if (!people.length) { ws.getCell('A1').value = 'Sin personas para este mes.'; continue; }
      const summary = buildMonthSheet(ws, { year, month, people, holidays, salary: cfg.salary, monthlyHours: cfg.monthlyHours, today: cfg.today, logoId });
      out.push({ sheet: ws.name, summary });
    }
    return { workbook: wb, summary: out };
  }

  /** Lista de meses entre "YYYY-MM" y "YYYY-MM" (ambos inclusive). */
  function monthRange(from, to) {
    let [y, m] = from.split('-').map(Number);
    const [ty, tm] = to.split('-').map(Number);
    const res = [];
    while (y < ty || (y === ty && m <= tm)) { res.push({ year: y, month: m }); m++; if (m > 12) { m = 1; y++; } }
    return res;
  }

  return { buildWorkbook, buildMonthSheet, monthRange, ecuadorHolidays, MESES, DEFAULTS };
});
