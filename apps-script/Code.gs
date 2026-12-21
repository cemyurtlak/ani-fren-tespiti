// Öndeki Araç Fren Tespiti — Google Apps Script kayıt alıcısı.
// Kurulum (bir kez):
//  1. script.google.com > Yeni proje > bu dosyanın içeriğini yapıştır.
//  2. Üstten "kurulum" fonksiyonunu seçip Çalıştır'a bas, izin ver.
//     Çalışınca Sheets dosyası ve Drive klasörü oluşur; Günlük'te (Ctrl+Enter) adresleri görürsün.
//  3. Dağıt > Yeni dağıtım > Tür: Web uygulaması; Yürüten: Ben; Erişim: Herkes. Dağıt.
//  4. Verilen "Web uygulaması URL"sini js/config.js içindeki KAYIT_URL'ye yapıştır.
//  5. TOKEN: kurulum() çalışınca rastgele bir anahtar üretilir; onu da config.js içindeki KAYIT_TOKEN'a yaz.

const OZELLIK = PropertiesService.getScriptProperties();

function kurulum() {
  const ss = SpreadsheetApp.create('Fren Tespiti Kayıtları');
  const sayfa = ss.getActiveSheet();
  sayfa.setName('Olaylar');
  sayfa.appendRow(['zaman', 'grup', 'saat_sn', 'yaklasma_orani', 'kirmizi_artis', 'alan_px', 'kirmizi_orani', 'goruntu_link']);
  sayfa.setFrozenRows(1);
  const klasor = DriveApp.createFolder('Fren Tespiti Görüntüleri');
  const token = Utilities.getUuid();
  OZELLIK.setProperties({ SHEET_ID: ss.getId(), FOLDER_ID: klasor.getId(), TOKEN: token });
  Logger.log('Sheets: ' + ss.getUrl());
  Logger.log('Drive klasörü: ' + klasor.getUrl());
  Logger.log('KAYIT_TOKEN (config.js içine yaz): ' + token);
}

function doPost(e) {
  try {
    const v = JSON.parse(e.postData.contents);
    if (v.token !== OZELLIK.getProperty('TOKEN')) return cevap({ ok: false, hata: 'yetkisiz' });
    let link = '';
    if (v.goruntu) {
      const klasor = DriveApp.getFolderById(OZELLIK.getProperty('FOLDER_ID'));
      const bayt = Utilities.base64Decode(v.goruntu.replace(/^data:image\/\w+;base64,/, ''));
      const dosya = klasor.createFile(Utilities.newBlob(bayt, 'image/jpeg', `olay_${v.grup || 'grup'}_${v.saat_sn}_${Date.now()}.jpg`));
      dosya.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      link = dosya.getUrl();
    }
    const sayfa = SpreadsheetApp.openById(OZELLIK.getProperty('SHEET_ID')).getSheetByName('Olaylar');
    sayfa.appendRow([new Date(), v.grup || '', v.saat_sn, v.oran, v.kirmiziArtis, v.alan, v.kirmizi, link]);
    return cevap({ ok: true, link: link });
  } catch (err) {
    return cevap({ ok: false, hata: String(err) });
  }
}

function doGet() {
  return cevap({ ok: true, mesaj: 'Kayıt alıcısı çalışıyor' });
}

function cevap(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
