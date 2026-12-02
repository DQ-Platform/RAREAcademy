# RARE Academy – Çatbot quraşdırması (≈10 dəq)

Çatbot sağ aşağıdadır: hazır suallar (toxunanda cavab yazılır), əlavə sual → admin panelinə düşür,
admin aktivdirsə canlı cavab verir, aktiv deyilsə ziyarətçi “Sorğunuz və sualınız qəbul edildi. Sizə geri dönüş ediləcək.” görür.
Ziyarətçi “Bildirişi aktiv et” seçsə, cavab veriləndə bildiriş alır.

## 1. Baza (məcburi)
Supabase → **SQL Editor** → `supabase-chat.sql` faylının içini yapışdırıb **Run**. (Təkrar işə salmaq təhlükəsizdir.)
Əgər CEO e-poçtu `rareacademyy@gmail.com` deyilsə, faylın içindəki `chat_is_admin()` funksiyasında dəyişin.

## 2. Saytı yeniləyin
Bütün fayllar GitHub-a yüklənib Render-də yenidən deploy olunur (yeni fayllar: `chat.js`, `chat.css`, `chat-config.js`,
`chat-avatar.png`, `admin-chat.js`, `results.js`, `nav-pro.js`, `sw.js`).

## 3. Admin tərəfi
`admin.html` → **💬 Çat**:
- **Aktiv** işarəsini qoyun – ziyarətçilər “Onlayn” görür (səhifə açıq qaldıqca; bağlananda ~75 san-dən sonra avtomatik oflayn olur).
- **🔔 Bildirişləri aktiv et** – yeni sual gələndə səs + brauzer bildirişi (panel başqa tabda olsa belə).
- Söhbət seçib cavab yazın (Enter – göndər). Ziyarətçi cavabı anında görür.

**🏆 Nəticələr** bölməsindən məzun kartları (ad, şəkil, istiqamət, bal, qəbul olduğu yer) əlavə edilir.

## 4. Yoxlama
1. Saytı açın → sağ aşağı avatar → hazır suala basın (cavab yazılmalıdır).
2. Öz sualınızı yazın → admin panelində **Çat**-da görünməlidir.
3. Admin “Aktiv” olmayanda ziyarətçiyə “qəbul edildi” mesajı gəlməlidir.

## 5. Sayt bağlı olanda da bildiriş (istəyə bağlı, Web Push)
Bu olmasa da bildiriş işləyir, amma yalnız sayt/panel brauzerdə açıq olanda.
1. `npx web-push generate-vapid-keys` → açıq (public) və gizli (private) açar.
2. Açıq açarı `chat-config.js`-də `VAPID_PUBLIC_KEY`-ə yazın.
3. Supabase CLI ilə:
```
supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:info@rareacademy.az WEBHOOK_SECRET=istənilən_uzun_söz
supabase functions deploy chat-push --no-verify-jwt
```
4. Supabase → **Database → Webhooks → Create**: cədvəl `chat_messages`, hadisə **Insert**, növ *Supabase Edge Function* → `chat-push`,
   HTTP başlıq: `x-webhook-secret` = yuxarıdakı `WEBHOOK_SECRET`.
5. Admin paneldə və saytda bildirişi yenidən aktiv edin.
(iPhone-da Web Push yalnız sayt “Ana ekrana əlavə edilib” olanda işləyir.)

## Qeydlər
- Redaktorun köhnə mətn dəyişiklikləri (səhifə quruluşu dəyişdiyi üçün) avtomatik sıfırlanıb; şəkil dəyişiklikləri qalır.
- Əvvəl admin redaktorunda istiqamətləri saxlamısınızsa, boş qalan “ətraflı məlumat” PDF mətnləri ilə avtomatik doldurulur.
- Çat işləməyəndə (SQL işə salınmayıb və s.) ziyarətçi sualı WhatsApp ilə göndərməyə yönləndirilir.

## Əlaqə vasitələri və WhatsApp yönləndirmə
1. Supabase SQL Editor-də `supabase-contacts.sql` işə salın (qeydiyyatda mobil nömrə sütunu).
2. Admin → **📞 Əlaqə vasitələri**: telefon / WhatsApp / e-poçt əlavə edin, dəyişin, “Aktiv” işarəsini götürüb gizlədin və ya “Sil” ilə ləğv edin.
   **Əsas** işarəli WhatsApp nömrəsinə qeydiyyatdan sonra hazır mesaj yönləndirilir (mesaj mətnini də eyni yerdə dəyişə bilərsiniz).

## Komanda (admin · menecer · müəllim) – şəxsi giriş linki
1. Supabase SQL Editor-də (supabase-chat.sql-dən SONRA) `supabase-staff.sql` işə salın.
2. Admin panel → **👥 Komanda** → ad, Gmail və rol yazıb “Əlavə et” basın. Şəxsi link avtomatik kopyalanır (WhatsApp ilə göndər düyməsi də var).
3. İşçi linkə basır → **dəvətdəki e-poçtla** daxil olur (kod və ya Google) → yalnız **💬 Çat** panelini görür:
   - **Aktiv** işarəsi: ziyarətçilərə “Onlayn” göstərilir (hər işçinin ayrıca statusu var, biri aktivdirsə kifayətdir).
   - Cavab yazanda ziyarətçi “Aysel · Müəllim” kimi görür.
4. Eyni e-poçtla əsas saytda da qeydiyyatsız daxil ola bilir.
5. **Telefona bildiriş (sayt bağlı olanda da):** 5-ci bölmədəki Web Push quraşdırması (VAPID açarı + `chat-push` funksiyası + Webhook) bir dəfə edilməlidir.
   Sonra hər işçi öz telefonunda paneli açıb **🔔 Bildirişləri aktiv et** basır. Android-də Chrome kifayətdir; iPhone-da əvvəl saytı “Ana ekrana əlavə et” etmək lazımdır.
   Bu quraşdırma olmasa bildiriş yalnız panel brauzerdə açıq olanda gəlir.
- Linkin təhlükəsizliyi: link yalnız dəvət olunan e-poçtla işləyir; “Yeni link” köhnəsini ləğv edir; “Söndür” girişi dayandırır.
- Səlahiyyətlər: **müəllim** yalnız çatı görür; **menecer** çat + **müraciətlər cədvəlini oxuyur** (status/qeyd dəyişə və silə bilmir); sayt ayarları yalnız baş adminlərdədir.
- Menecer müraciətləri görsün deyə `supabase-staff.sql` faylını (yenilənmiş) yenidən işə salın.
