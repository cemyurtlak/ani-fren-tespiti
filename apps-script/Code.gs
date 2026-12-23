// Öndeki Araç Fren Tespiti — Google Apps Script kayıt alıcısı.
// Kurulum (bir kez):
//  1. script.google.com > Yeni proje > bu dosyanın içeriğini yapıştır.
//  2. Üstten "kurulum" fonksiyonunu seçip Çalıştır'a bas, izin ver.
//     Çalışınca Sheets dosyası ve Drive klasörü oluşur; Günlük'te (Ctrl+Enter) adresleri görürsün.
//  3. Dağıt > Yeni dağıtım > Tür: Web uygulaması; Yürüten: Ben; Erişim: Herkes. Dağıt.
//  4. Verilen "Web uygulaması URL"sini js/config.js içindeki KAYIT_URL'ye yapıştır.
//  5. TOKEN: kurulum() çalışınca rastgele bir anahtar üretilir; onu da config.js içindeki KAYIT_TOKEN'a yaz.
// Güncelleme: kodu değiştirdikten sonra Dağıt > Dağıtımları yönet > (kalem) > Sürüm: Yeni sürüm > Dağıt.
// Böylece adres (URL) değişmez.

const OZELLIK = PropertiesService.getScriptProperties();
const BASLIKLAR = ['zaman', 'grup', 'saat_sn', 'yaklasma_orani', 'kirmizi_artis', 'alan_px', 'kirmizi_orani',
                   'goruntu_link', 'ttc_sn', 'fren_once'];

function kurulum() {
  const ss = SpreadsheetApp.create('Fren Tespiti Kayıtları');
  const sayfa = ss.getActiveSheet();
  sayfa.setName('Olaylar');
  sayfa.appendRow(BASLIKLAR);
  sayfa.setFrozenRows(1);
  const klasor = DriveApp.createFolder('Fren Tespiti Görüntüleri');
  const token = Utilities.getUuid();
  OZELLIK.setProperties({ SHEET_ID: ss.getId(), FOLDER_ID: klasor.getId(), TOKEN: token });
  Logger.log('Sheets: ' + ss.getUrl());
  Logger.log('Drive klasörü: ' + klasor.getUrl());
  Logger.log('KAYIT_TOKEN (config.js içine yaz): ' + token);
}

// Eski kurulumlarda eksik başlıkları tamamlar (yeni sütunlar sona eklenir)
function basliklariTamamla(sayfa) {
  const mevcut = sayfa.getRange(1, 1, 1, BASLIKLAR.length).getValues()[0];
  BASLIKLAR.forEach((b, i) => { if (!mevcut[i]) sayfa.getRange(1, i + 1).setValue(b); });
}

const OTURUM_BASLIK = ['baslangic', 'grup', 'oturum', 'sure_sn', 'kare', 'arac_kare', 'fren_kare', 'yaklasma_kare',
                       'uyari', 'en_kucuk_ttc', 'en_buyuk_artis', 'kare_hizi', 'ham_veri_link', 'cihaz', 'guncelleme'];

// Bir ölçüm oturumunun ham verisi (her kare): Drive'a CSV dosyası + "Oturumlar" sayfasına özet satırı.
// Aynı oturum tekrar gelirse (dakikalık yükleme) dosya ve satır güncellenir.
function hamKaydet(v) {
  const klasor = DriveApp.getFolderById(OZELLIK.getProperty('FOLDER_ID'));
  const ad = `ham_${(v.grup || 'grup').replace(/[^\w\-]/g, '_')}_${String(v.oturum).replace(/[^\w\-]/g, '_')}.csv`;
  const dosyalar = klasor.getFilesByName(ad);
  const dosya = dosyalar.hasNext() ? dosyalar.next() : klasor.createFile(ad, '', 'text/csv');
  dosya.setContent('\ufeff' + (v.csv || ''));
  const ss = SpreadsheetApp.openById(OZELLIK.getProperty('SHEET_ID'));
  const sayfa = ss.getSheetByName('Oturumlar') || ss.insertSheet('Oturumlar');
  if (sayfa.getLastRow() === 0) { sayfa.appendRow(OTURUM_BASLIK); sayfa.setFrozenRows(1); }
  const o = v.ozet || {};
  const satir = [o.baslangic ? new Date(o.baslangic) : new Date(), v.grup || '', v.oturum, o.sure_sn, o.kare, o.arac_kare,
    o.fren_kare, o.yaklasma_kare, o.uyari, o.en_kucuk_ttc === null ? '' : o.en_kucuk_ttc,
    o.en_buyuk_artis === null ? '' : o.en_buyuk_artis, o.kare_hizi === null ? '' : o.kare_hizi, dosya.getUrl(), o.cihaz || '', new Date()];
  const son = sayfa.getLastRow();
  const oturumlar = son > 1 ? sayfa.getRange(2, 3, son - 1, 1).getValues().map(x => String(x[0])) : [];
  const i = oturumlar.indexOf(String(v.oturum));
  if (i >= 0) sayfa.getRange(i + 2, 1, 1, satir.length).setValues([satir]);
  else sayfa.appendRow(satir);
  return cevap({ ok: true, link: dosya.getUrl() });
}

function doPost(e) {
  try {
    const v = JSON.parse(e.postData.contents);
    if (v.token !== OZELLIK.getProperty('TOKEN')) return cevap({ ok: false, hata: 'yetkisiz' });
    if (v.tur === 'ham') {
      const kilit = LockService.getScriptLock(); kilit.waitLock(20000);
      try { return hamKaydet(v); } finally { kilit.releaseLock(); }
    }

    // Aynı kayıt (ağ kopması nedeniyle) yeniden gelirse ikinci kez yazma
    const onbellek = CacheService.getScriptCache();
    if (v.id && onbellek.get('k_' + v.id)) return cevap({ ok: true, tekrar: true });

    let link = '';
    if (v.goruntu) {
      const klasor = DriveApp.getFolderById(OZELLIK.getProperty('FOLDER_ID'));
      const bayt = Utilities.base64Decode(v.goruntu.replace(/^data:image\/\w+;base64,/, ''));
      const ad = `olay_${(v.grup || 'grup').replace(/[^\w\-]/g, '_')}_${v.saat_sn}_${Date.now()}.jpg`;
      // Görüntüler plaka/kişi içerebilir: herkese açık paylaşılmaz, yalnızca sahibi (ve klasörü paylaştıkları) görür
      const dosya = klasor.createFile(Utilities.newBlob(bayt, 'image/jpeg', ad));
      link = dosya.getUrl();
    }
    const sayfa = SpreadsheetApp.openById(OZELLIK.getProperty('SHEET_ID')).getSheetByName('Olaylar');
    basliklariTamamla(sayfa);
    const zaman = v.zaman && !isNaN(new Date(v.zaman)) ? new Date(v.zaman) : new Date(); // olayın gerçek zamanı
    sayfa.appendRow([zaman, v.grup || '', v.saat_sn, v.oran, v.kirmiziArtis, v.alan, v.kirmizi, link,
                     v.ttc === null || v.ttc === undefined ? '' : v.ttc,
                     v.frenOnce === undefined ? '' : (v.frenOnce ? 'evet' : 'hayır')]);
    if (v.id) onbellek.put('k_' + v.id, '1', 21600);   // 6 saat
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
