// Browser text shaping keeps Indic scripts and rupee glyphs intact in the PDF.
export async function statement(month, rows, report, t, money) {
  const { jsPDF } = await import("jspdf");
  await document.fonts.ready;
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const canvas = document.createElement("canvas");
  canvas.width = 1190;
  canvas.height = 1684;
  const ctx = canvas.getContext("2d");
  const family = getComputedStyle(document.body).fontFamily;
  let y,
    page = 0;
  function flush() {
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 595, 842);
  }
  function start() {
    if (page) {
      flush();
      pdf.addPage();
    }
    page++;
    ctx.fillStyle = "#faf7ec";
    ctx.fillRect(0, 0, 1190, 1684);
    ctx.fillStyle = "#173d33";
    ctx.fillRect(0, 0, 1190, 132);
    ctx.fillStyle = "#ffdb8c";
    ctx.font = "bold 38px Georgia";
    ctx.fillText("Samarth AI", 54, 80);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 29px " + family;
    ctx.fillText(t("Monthly statement") + " · " + month, 355, 80, 775);
    ctx.fillStyle = "#173d33";
    ctx.font = "24px " + family;
    ctx.fillText(String(page), 1090, 1640);
    y = 190;
  }
  function line(text, bold = false) {
    ctx.font = (bold ? "bold " : "") + "27px " + family;
    let part = "";
    for (const token of text) {
      if (ctx.measureText(part + token).width > 1060) {
        write(part, bold);
        part = "";
      }
      part += token;
    }
    write(part, bold);
  }
  function write(text, bold) {
    if (y > 1570) start();
    ctx.font = (bold ? "bold " : "") + "27px " + family;
    ctx.fillStyle = bold ? "#173d33" : "#334b43";
    ctx.fillText(text, 55, y);
    y += 44;
  }
  function totals(item) {
    line(
      t("Harvest sales") +
        " " +
        money(item.sale) +
        "   ·   " +
        t("Expenses") +
        " " +
        money(item.expense),
    );
    line(t("Profit or loss") + " " + money(item.net), true);
    y += 14;
  }
  start();
  totals(report.total);
  line(t("Recorded sales minus recorded expenses."));
  y += 20;
  line(t("By crop"), true);
  for (const item of report.crops) {
    if (y > 1410) start();
    line(item.crop, true);
    totals(item);
  }
  line(t("Transactions"), true);
  for (const r of rows) {
    if (y > 1360) start();
    line(
      [
        r.entry_day,
        r.crop,
        t(r.kind === "sale" ? "Harvest sale" : "Expense"),
        money(r.amount_paise),
      ].join("  ·  "),
      true,
    );
    if (r.note) line(r.note);
    y += 16;
  }
  flush();
  pdf.save("Samarth-" + month + ".pdf");
}
