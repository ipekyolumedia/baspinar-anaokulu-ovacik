(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const WA = '905320623583';
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- tarih: gün hesapları UTC öğlesinde, "bugün" İstanbul'a göre ---- */
const parca = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Istanbul', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23', weekday:'short'}).formatToParts(new Date()).map(p => [p.type, p.value]));
const iso = d => d.toISOString().slice(0, 10);
const gunYap = s => new Date(s + 'T12:00:00Z');
const bugun = gunYap(`${parca.year}-${parca.month}-${parca.day}`);
const ekle = (d, n) => new Date(d.getTime() + n * 864e5);
const TATIL = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29'];
const okulGunu = d => d.getUTCDay() % 6 !== 0 && !TATIL.includes(iso(d).slice(5));
const okulGunleri = (d, n) => { const l = []; while (l.length < n) { if (okulGunu(d)) l.push(d); d = ekle(d, 1); } return l; };
const yaz = (d, o) => new Intl.DateTimeFormat('tr-TR', {timeZone:'UTC', ...o}).format(d);
const uzun = d => yaz(d, {day:'numeric', month:'long', year:'numeric', weekday:'long'});

const secenekler = (kutu, ad, liste) => { kutu.innerHTML = ''; liste.forEach(([deger, metin, kucuk]) => {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  i.type = 'radio'; i.name = ad; i.value = deger; s.textContent = metin;
  if (kucuk) { const k = document.createElement('small'); k.textContent = kucuk; s.append(k); }
  l.append(i, s); kutu.append(l); }); };

/* ---- ön kayıt ---- */
const form = $('#form'), adimlar = $$('[data-adim]'), hata = $('#hata');
const yil = bugun.getUTCFullYear(), ay = bugun.getUTCMonth();
const okulYili = ay >= 8 ? yil + 1 : yil;
const donem = [['Şubat', ay >= 1 ? yil + 1 : yil, 1], ['Eylül', ay >= 8 ? yil + 1 : yil, 8]].sort((a, b) => a[1] * 12 + a[2] - b[1] * 12 - b[2]).map(x => `${x[0]} ${x[1]}`);
secenekler($('#yillar'), 'yil', Array.from({length: 6}, (_, i) => String(okulYili - 2 - i)).map(y => [y, y]));
secenekler($('#baslangic'), 'baslangic', ['En kısa sürede', ...donem, 'Henüz karar vermedim'].map(x => [x, x]));
secenekler($('#gunler'), 'gun', okulGunleri(ekle(bugun, 1), 10).map(d => [iso(d), yaz(d, {day:'numeric', month:'short'}), yaz(d, {weekday:'long'})]));
secenekler($('#saatler'), 'saat', ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map(x => [x, x]));

let adim = 0;
const al = ad => (new FormData(form).get(ad) || '').toString().trim();
const satirlar = () => [
  ['Doğum yılı', al('yil')], ['Başlangıç', al('baslangic')],
  ['Ziyaret isteği', `${uzun(gunYap(al('gun')))}, ${al('saat')}`],
  ['Veli', al('veli').replace(/\s+/g, ' ')], ['Telefon', al('tel')], ['Not', al('not').replace(/\s+/g, ' ') || 'Yok']];
const git = (n, odak = true) => {
  adim = n; hata.textContent = '';
  adimlar.forEach((f, i) => f.hidden = i !== n);
  $$('.adimlar li').forEach((l, i) => { l.classList.toggle('tamam', i < n); i === n ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
  $('#geri').hidden = n === 0;
  $('#ileri').textContent = n === 3 ? "WhatsApp'ta aç" : 'Devam et';
  if (n === 3) { $('#ozet').innerHTML = ''; satirlar().forEach(([b, d]) => { const k = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = b; dd.textContent = d; k.append(dt, dd); $('#ozet').append(k); }); }
  if (odak) { adimlar[n].querySelector('legend').focus({preventScroll: true}); if (form.getBoundingClientRect().top < 60) form.scrollIntoView({block: 'start', behavior: sakin ? 'auto' : 'smooth'}); }
};
const telTamam = t => /^(0|90|0090)?[2-5]\d{9}$/.test(t.replace(/\D/g, ''));
const denetle = () => {
  if (adim === 0) return !al('yil') ? 'Doğum yılını seçin.' : !al('baslangic') ? 'Düşündüğünüz başlangıcı seçin.' : '';
  if (adim === 1) return !al('gun') ? 'Ziyaret için bir gün seçin.' : !al('saat') ? 'Ziyaret için bir saat seçin.' : '';
  if (adim === 2) {
    const v = al('veli').length < 3, t = !telTamam(al('tel'));
    form.veli.setAttribute('aria-invalid', v); form.tel.setAttribute('aria-invalid', t);
    if (v) form.veli.focus(); else if (t) form.tel.focus();
    return v ? 'Adınızı ve soyadınızı yazın.' : t ? 'Telefonu alan koduyla yazın. Örnek: 0532 000 00 00' : '';
  }
  return form.onay.checked ? '' : 'Devam etmek için aydınlatma metnini onaylayın.';
};
form.addEventListener('submit', e => {
  e.preventDefault();
  const h = denetle(); hata.textContent = h; if (h) return;
  if (adim < 3) return git(adim + 1);
  const mesaj = ['*Ön kayıt isteği | Ovacık Şubesi*', '', ...satirlar().map(([b, d]) => `${b}: ${d}`), '', 'Ziyaretin onayını bekliyorum.'].join('\n');
  const url = `https://wa.me/${WA}?text=${encodeURIComponent(mesaj)}`;
  $('#tekrar-ac').href = url; $('#z-gun').value = al('gun'); $('#z-saat').value = al('saat');
  form.hidden = true; $('#bitti').hidden = false; $('#bitti h3').focus({preventScroll: true});
  $('#bitti').scrollIntoView({block: 'start', behavior: sakin ? 'auto' : 'smooth'});
  window.open(url, '_blank', 'noopener');
});
form.addEventListener('change', () => hata.textContent = '');
$('#geri').onclick = () => git(adim - 1);
$('#yeniden').onclick = () => { $('#bitti').hidden = true; form.hidden = false; git(0); };

/* onaylanan ziyaret için .ics (İstanbul = UTC+3) */
$('#ics').onclick = () => {
  const g = $('#z-gun').value, s = $('#z-saat').value;
  $('#ics-hata').textContent = g && s ? '' : 'Gün ve saati seçin.'; if (!g || !s) return;
  const t = new Date(`${g}T${s}:00+03:00`), b = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Baspinar Anaokulu Ovacik//Ziyaret//TR', 'BEGIN:VEVENT', `UID:${b(t)}-ziyaret@baspinar-ovacik`, `DTSTAMP:${b(new Date())}`, `DTSTART:${b(t)}`, `DTEND:${b(new Date(+t + 36e5))}`,
    'SUMMARY:Başpınar Anaokulu Ovacık ziyareti', 'LOCATION:Ovacık\\, 548. Cadde 21E\\, 06280 Keçiören/Ankara', 'DESCRIPTION:Telefon: 0532 062 35 83', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Okul ziyareti', 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], {type: 'text/calendar;charset=utf-8'})); a.download = 'okul-ziyareti.ics';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

/* ---- okulda bir gün ---- */
const GUN = [
  ['Karşılama', 'Karşılama', "Okul 08:00'de açılır. Kısa bir vedayla gün başlar."],
  ['Kahvaltı', 'Kahvaltı', 'Güne birlikte yapılan kahvaltıyla devam edilir.'],
  ['Etkinlik', 'Etkinlik zamanı', 'Oyun, el işi, İngilizce ya da jimnastik: her günün etkinliği farklı.'],
  ['Öğle yemeği', 'Öğle yemeği', 'Öğle yemeği okulda, arkadaşlarla yenir.'],
  ['İkindi', 'İkindi kahvaltısı', 'Öğleden sonra küçük bir sofra daha kurulur.'],
  ['Eve dönüş', 'Eve dönüş', "Günün anlatılacak çok şeyi var. Okul 18:00'de kapanır."]];
const yay = $('#yay'), iz = $('#iz'), boy = yay.getTotalLength(), aralik = $('#gun-aralik'); let durak = -1;
GUN.forEach((g, i) => {
  const p = yay.getPointAtLength(boy * i / 5), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 9); $('#noktalar').append(c);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = g[0]; b.onclick = () => kaydir(i); $('#duraklar').append(b);
});
iz.style.strokeDasharray = boy;
const gunCiz = v => {
  const p = yay.getPointAtLength(boy * v / 5);
  ['#gunes', '#hale'].forEach(s => { $(s).setAttribute('cx', p.x); $(s).setAttribute('cy', p.y); });
  iz.style.strokeDashoffset = boy * (1 - v / 5);
  const [a, z, o] = v < 2.5 ? [[228,243,251], [253,247,222], v / 2.5] : [[253,247,222], [253,232,222], v / 2.5 - 1];
  $('.gun-ic').style.setProperty('--gokyuzu', `rgb(${a.map((x, i) => Math.round(x + (z[i] - x) * o)).join()})`);
  const n = Math.round(v); if (n === durak) return; durak = n;
  $('#gun-ad').textContent = GUN[n][1]; $('#gun-acik').textContent = GUN[n][2]; aralik.setAttribute('aria-valuetext', GUN[n][1]);
  [...$('#duraklar').children].forEach((b, i) => b.setAttribute('aria-pressed', i === n));
};
let kare;
const kaydir = hedef => { cancelAnimationFrame(kare); const bas = +aralik.value, t0 = performance.now();
  if (sakin) { aralik.value = hedef; return gunCiz(hedef); }
  const adimla = t => { const k = Math.min(1, (t - t0) / 650), v = bas + (hedef - bas) * (1 - (1 - k) ** 3); aralik.value = v; gunCiz(v); if (k < 1) kare = requestAnimationFrame(adimla); };
  kare = requestAnimationFrame(adimla); };
aralik.oninput = () => { cancelAnimationFrame(kare); gunCiz(+aralik.value); };
aralik.onchange = () => kaydir(Math.round(+aralik.value));
aralik.onkeydown = e => { const y = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[e.key]; if (y) { e.preventDefault(); kaydir(Math.max(0, Math.min(5, durak + y))); } };
gunCiz(0);
const sahne = $(".gok svg"), yerden = e => { const k = sahne.getBoundingClientRect(); aralik.value = ((e.clientX - k.left) / k.width * 1000 - 50) / 180; gunCiz(+aralik.value); };
let tut = false;
sahne.onpointerdown = e => { tut = true; cancelAnimationFrame(kare); sahne.setPointerCapture(e.pointerId); yerden(e); };
sahne.onpointermove = e => tut && yerden(e);
sahne.onpointerup = sahne.onpointercancel = () => { if (tut) { tut = false; kaydir(Math.round(+aralik.value)); } };

/* ---- yorumlar ---- */
const serit = $('#yorumlar'), oklar = $$('.oklar button');
const okla = () => { oklar[0].disabled = serit.scrollLeft < 8; oklar[1].disabled = serit.scrollLeft + serit.clientWidth > serit.scrollWidth - 8; };
oklar.forEach(b => b.onclick = () => serit.scrollBy({left: b.dataset.yon * (serit.children[0].offsetWidth + 18), behavior: sakin ? 'auto' : 'smooth'}));
serit.addEventListener('scroll', okla, {passive: true}); addEventListener('resize', okla); okla();

/* ---- ilk hafta rehberi (yalnızca bu cihazda) ---- */
const ANAHTAR = 'baspinar-ilk-hafta';
const YAS = ['2 yaş ve altı', '3 yaş', '4 yaş', '5–6 yaş'];
const CANTA = ['Mevsime uygun bir takım yedek kıyafet', 'Yedek iç çamaşırı ve çorap', 'Kolay giyilen, rahat ayakkabı', 'Suluk', 'Kıyafet ve eşyalara isim etiketi'];
const CANTA_YAS = [['Bez ve ıslak mendil', 'Bir takım daha yedek kıyafet', 'Uyurken sevdiği küçük örtü ya da oyuncak'], ['Bir takım daha yedek kıyafet', 'Evden tanıdık, küçük bir eşya'], ['Kendi açıp kapatabildiği bir çanta'], ['Kendi açıp kapatabildiği bir çanta', 'Okul isterse resim defteri ve boya kalemi']];
const HAFTA = [
  ['Kısa bir tanışma', 'Sınıfı, lavaboyu ve bahçeyi birlikte görün. Ne kadar kalacağınızı öğretmenle kararlaştırın.'],
  ['Aynı veda', 'Kısa ve sevecen bir veda seçin, her sabah onu tekrarlayın. Dönüşünüzü “yemekten sonra” gibi tanıdık bir anla anlatın.'],
  ['Bir öğün okulda', 'Öğretmen de uygun görürse okulda bir öğün yesin. Akşam ne yediğini değil, kiminle oturduğunu sorun.'],
  ['Biraz daha uzun', 'Süreyi öğretmenle birlikte uzatın. Zorlandıysa bir önceki günün süresinde kalmak da olur.'],
  ['Haftaya bakış', 'Öğretmenle beş dakika konuşun: neyi sevdi, nerede zorlandı? Hafta sonunu sakin geçirin.']];
const SORU = ['Hangi yaş gruplarını kabul ediyorsunuz, sınıflar kaç kişi?', 'Uyum haftasında yanında ne kadar kalabilirim?', 'Gün içinde bizi nasıl bilgilendiriyorsunuz?', 'Çocuğumu okuldan kimler teslim alabilir?', 'Ücrete neler dahil?'];
const SORU_YAS = [['Uyku ve bez değişimi nasıl düzenleniyor?'], ['Öğle uykusu var mı, uyumayan çocuklar ne yapıyor?'], ['Gün içinde serbest oyuna ne kadar zaman ayrılıyor?'], ['İlkokula hazırlık için neler yapıyorsunuz?']];
let kayit = {yas: 1, gun: '', isaret: [], soru: []};
try { const k = JSON.parse(localStorage.getItem(ANAHTAR)); if (k && Array.isArray(k.isaret) && Array.isArray(k.soru) && YAS[k.yas]) kayit = k; } catch {}
const sakla = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(kayit)); } catch {} };
const basGun = () => okulGunleri(/^\d{4}-\d\d-\d\d$/.test(kayit.gun) && gunYap(kayit.gun) >= bugun ? gunYap(kayit.gun) : ekle(bugun, 1), 1)[0];
const kartSorulari = $$('[data-soru]').map(b => b.dataset.soru);
const listeler = () => ({canta: [...CANTA, ...CANTA_YAS[kayit.yas]], soru: [...SORU, ...SORU_YAS[kayit.yas], ...kayit.soru.filter(s => kartSorulari.includes(s))], hafta: okulGunleri(basGun(), 5)});
const isaretli = (ul, liste) => { ul.innerHTML = ''; liste.forEach(m => {
  const li = document.createElement('li'), l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  i.type = 'checkbox'; i.checked = kayit.isaret.includes(m); s.textContent = m;
  i.onchange = () => { kayit.isaret = i.checked ? [...kayit.isaret, m] : kayit.isaret.filter(x => x !== m); sakla(); paylas(); };
  l.append(i, s); li.append(l); ul.append(li); }); };
const paylas = () => { const {canta, soru, hafta} = listeler(), k = m => (kayit.isaret.includes(m) ? '✓ ' : '• ') + m;
  $('#r-paylas').href = 'https://wa.me/?text=' + encodeURIComponent([`*İlk Hafta Rehberi* (${YAS[kayit.yas]})`, `Başlangıç: ${uzun(hafta[0])}`, '', '*Çanta*', ...canta.map(k), '', '*İlk hafta*', ...hafta.map((d, i) => `${yaz(d, {day: 'numeric', month: 'long', weekday: 'short'})}: ${HAFTA[i][0]}`), '', '*Sorulacaklar*', ...soru.map(k), '', 'Genel öneridir. Okulun kendi listesi geçerlidir.'].join('\n')); };
const rehberCiz = () => { const {canta, soru, hafta} = listeler();
  $$('[name=ryas]').forEach((r, i) => r.checked = i === kayit.yas); $('#r-gun').value = iso(hafta[0]);
  $('#r-baslik').textContent = `${YAS[kayit.yas]}, başlangıç ${uzun(hafta[0])}`;
  isaretli($('#r-canta'), canta); isaretli($('#r-soru'), soru);
  $('#r-hafta').innerHTML = ''; hafta.forEach((d, i) => { const li = document.createElement('li'), t = document.createElement('time'), v = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p');
    t.dateTime = iso(d); t.textContent = yaz(d, {day: 'numeric', month: 'long', weekday: 'short'}); b.textContent = HAFTA[i][0]; p.textContent = HAFTA[i][1]; v.append(b, p); li.append(t, v); $('#r-hafta').append(li); });
  $$('[data-soru]').forEach(b => { const var_ = kayit.soru.includes(b.dataset.soru); b.setAttribute('aria-pressed', var_); b.textContent = b.dataset.soru; const e = document.createElement('b'); e.textContent = var_ ? 'Sorularınıza eklendi ✓' : 'Bu soruyu listeme ekle'; b.append(e); });
  paylas(); };
secenekler($('#r-yas'), 'ryas', YAS.map((y, i) => [i, y]));
$('#r-yas').onchange = e => { kayit.yas = +e.target.value; sakla(); rehberCiz(); };
$('#r-gun').min = iso(bugun);
$('#r-gun').onchange = e => { kayit.gun = e.target.value; sakla(); rehberCiz(); };
$$('[data-soru]').forEach(b => b.onclick = () => { const s = b.dataset.soru; kayit.soru = kayit.soru.includes(s) ? kayit.soru.filter(x => x !== s) : [...kayit.soru, s]; sakla(); rehberCiz(); });
$('#r-yazdir').onclick = () => print();
$('#r-temizle').onclick = () => { kayit = {yas: 1, gun: '', isaret: [], soru: []}; try { localStorage.removeItem(ANAHTAR); } catch {} rehberCiz(); };
rehberCiz();

/* ---- galeri, harita, durum, mobil çubuk ---- */
const dlg = $('#buyuk');
$('#kareler').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = b.querySelector('img'), i = dlg.querySelector('img'); i.src = r.src; i.alt = r.alt; dlg.querySelector('p').textContent = b.querySelector('span').textContent; dlg.showModal(); };
$('#buyuk-kapat').onclick = () => dlg.close();
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
$('#harita-ac').onclick = () => { const f = document.createElement('iframe'); f.title = 'Başpınar Anaokulu Ovacık Şubesi haritada'; f.src = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000!2d32.828266!3d40.0085648!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14d34d6d606335f9%3A0xb5ae449403f69f05!2zw5Z6ZWwgQmHFn3DEsW5hciBBbmFva3VsdSBPdmFjxLFrIMWedWJlc2k!5e0!3m2!1str!2str'; $('#harita').replaceChildren(f); };
if (okulGunu(bugun)) { const s = +parca.hour; $('#durum').textContent = s >= 8 && s < 18 ? 'Okul şu an açık.' : 'Okul şu an kapalı.'; } else $('#durum').textContent = 'Okul bugün kapalı.';
const gorunen = new Set(), goz = new IntersectionObserver(l => { l.forEach(x => x.isIntersecting ? gorunen.add(x.target) : gorunen.delete(x.target)); $('#mobil').classList.toggle('acik', !gorunen.size); });
[$('.acilis'), $('.kayit')].forEach(x => goz.observe(x));
})();
