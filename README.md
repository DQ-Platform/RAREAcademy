# RARE Academy

Statik sayt (HTML + CSS + JS), build tələb olunmur. **Render:** New > Static Site, Publish directory: `.`

## Quruluş
- `index.html`, `style.css`, `script.js` – səhifə
- `auth.js` – Supabase: e-poçt kodu ilə təsdiq, (istəyə bağlı) Google girişi, qeydiyyat müraciətləri
- `supabase-config.js` – Supabase URL və ictimai (anon) açar
- `supabase/schema.sql` – cədvəllər və təhlükəsizlik qaydaları (SQL Editor-də bir dəfə işə salınır)
- `supabase/email-template.html` – kod məktubunun şablonu
- `admin.html`, `admin.js` – Admin/CEO paneli; `cms.js` – panel ayarlarını sayta tətbiq edir
- `consent.js` – kuki icazəsi paneli
- `SUPABASE-SETUP.md` – quraşdırma təlimatı

`script.js`-in əvvəlindəki `CONFIG` obyektində sınaq platforması, sosial şəbəkə, video linkləri və form endpoint-i yazılır.

## Admin redaktoru (yeni)
- **Birdəfəlik quraşdırma:** Supabase → SQL Editor-də `supabase-editor.sql` faylını işə salın (redaktə və şəkil yükləmə icazələri).
- `rareacademyy@gmail.com` ilə daxil olanda istiqamət seçmək məcburi deyil; kod təsdiqindən sonra **"Admin kimi / Tələbə kimi daxil ol"** seçimi çıxır. Menyuda "Rolu dəyiş" ilə sonradan dəyişmək olar.
- Admin rejimində: mətnə, şəkilə (hero fonu, loqo), slayd mətninə və kartlara **iki dəfə toxunun/klikləyin** → redaktə; Enter/✓ saxlayır, Esc ləğv edir, ↺ standarta qaytarır, 🗑 silir.
- İstiqamətlər: kart üzərində ◀ ▶ (sıra), ✎ (məlumat), ✕ (sil), **"＋ İstiqamət əlavə et"**; karta basanda açılan pəncərədə ad, ikon və istənilən sayda "Müddət / Qiymət / ..." məlumat blokları əlavə olunur. Tələbələr həmin məlumatı görür.
- Yeni fayllar: `editor.js`, `editor.css`, `edits.js`, `programs.js`, `site-extra.css`.

## Çatbot, Nəticələr və naviqasiya (yeni)
- `chat.js`, `chat.css`, `chat-config.js`, `chat-avatar.png`, `sw.js`, `supabase-chat.sql`, `supabase/functions/chat-push` – sağ aşağı çatbot. Quraşdırma: **CHAT-SETUP.md**
- `admin-chat.js` – admin panelində **Çat** və **Nəticələr** bölmələri; `results.js` – saytda məzun kartları
- `nav-pro.js` – yan bölmə naviqasiyası və hamar keçid

## Rəsmi dizayn qatı
`theme-official.css` ən son yüklənir (sakit palitra, qızılı vurğu, düzbucaqlıya yaxın düymələr, bayraq rəngli üst xətt). Köhnə görünüşə qayıtmaq üçün `index.html`-dəki həmin `<link>` sətrini silin.
