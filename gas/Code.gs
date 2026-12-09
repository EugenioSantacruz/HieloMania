/**
 * HieloMania - Backend Google Apps Script (Plantilla lista para clasp)
 *
 * Cuando se integre con Google Sheets:
 * 1. Configurar SPREADSHEET_ID o usar SpreadsheetApp.getActiveSpreadsheet().
 * 2. Implementar la lectura/escritura sobre las hojas: Productos, MovimientosStock, Ventas, Clientes.
 */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('HieloMania — Ventas y Stock')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function ping() {
  return { ok: true, timestamp: new Date().toISOString() };
}
