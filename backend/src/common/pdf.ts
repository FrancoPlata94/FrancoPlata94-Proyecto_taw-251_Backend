import { Response } from 'express';
import PDFDocument from 'pdfkit';

export interface Tabla { titulo: string; columnas: string[]; filas: (string | number)[][] }

/** Dibuja una tabla simple en un PDF y lo envía como descarga */
export function enviarPdf(res: Response, archivo: string, tabla: Tabla) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=${archivo}`);
  doc.pipe(res);

  doc.fontSize(18).fillColor('#0f5c4d').text(`FarmaGest – ${tabla.titulo}`);
  doc.fontSize(9).fillColor('#66726d').text(`Generado el ${new Date().toLocaleString('es-BO')}`);
  doc.moveDown();

  const ancho = (doc.page.width - 80) / tabla.columnas.length;
  let y = doc.y;
  const dibujarFila = (celdas: (string | number)[], negrita: boolean) => {
    if (y > doc.page.height - 60) { doc.addPage(); y = 40; }
    doc.font(negrita ? 'Helvetica-Bold' : 'Helvetica').fontSize(10).fillColor('#1b2421');
    celdas.forEach((c, i) => doc.text(String(c), 40 + i * ancho, y, { width: ancho - 6, lineBreak: false, ellipsis: true }));
    y += 20;
    doc.moveTo(40, y - 4).lineTo(doc.page.width - 40, y - 4).strokeColor('#dfe5df').stroke();
  };

  dibujarFila(tabla.columnas, true);
  tabla.filas.forEach(f => dibujarFila(f, false));
  if (!tabla.filas.length) doc.text('Sin datos para mostrar', 40, y);
  doc.end();
}
