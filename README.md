# Çoğunluk Yazar · Oylama sitesi

Kurulum bir kez yapılır. Sonra YouTube'a bölüm attığında site kendini günceller.

**Oylar nereden gelir:** site oyları + YouTube yorumları + Instagram yorumları. TikTok bölümleri geriden geldiği için sayılmaz.

## Kurulum

### 1) GitHub
1. **New repository** → ad: `KULLANICI_ADIN.github.io`, **Public** → Create. Ana dalın adı `main` olsun.
2. **Settings → Pages → Source: GitHub Actions** seç. ("Deploy from a branch" değil.)
3. **Add file → Upload files** → klasördeki her şeyi yükle → Commit. `.github` ve `scripts` klasörleri de gitmeli.
   `.github` gitmediyse: **Add file → Create new file** → ad: `.github/workflows/guncelle.yml` → dosyanın içeriğini yapıştır.
4. **Actions** sekmesinde "Siteyi guncelle" yeşil olunca site açılır: `https://KULLANICI_ADIN.github.io/`

### 2) YouTube yorumları (ücretsiz)
1. console.cloud.google.com → yeni proje → **YouTube Data API v3** → Enable.
2. **Credentials → Create credentials → API key**. Anahtarı yalnızca YouTube Data API v3 ile sınırla.
3. GitHub deposu → **Settings → Secrets and variables → Actions → New repository secret** → ad: `YOUTUBE_API_KEY`.

### 3) Site oyları (Supabase, ücretsiz)
1. supabase.com → **New project**.
2. **SQL Editor** → `supabase-kurulum.sql` içeriğini yapıştır → **Run**.
3. Project URL ve `sb_publishable_…` anahtarını `config.js` içindeki `supabase` bölümüne yaz. `sb_secret_…` anahtarını asla yazma.

### 4) Instagram yorumları
1. Instagram hesabını **Profesyonel hesaba** (İçerik üreticisi) çevir.
2. developers.facebook.com → uygulama oluştur → Instagram API (Instagram Login) → hesabını ekle → yorum izniyle erişim anahtarı üret.
3. GitHub'a `INSTAGRAM_TOKEN` adıyla secret olarak ekle.
4. Bu anahtarın süresi yaklaşık 60 günde dolar, yenilemen gerekir.

Bunu yapmazsan Instagram sayılarını `config.js` → `manualComments` içine elle yazabilirsin.

## Açıklama kalıbı (önemli)
Site yeni bölümü YouTube başlığından ve açıklamasından okur:
- Başlıkta `Çalan Koli Bölüm 5`
- Açıklamada soru: `Barış ... mı, yoksa ... mı?`
- Açıklamada seçenekler büyük harfle: `İMZA ya da KORU yaz`

Instagram açıklamasında da `5. Bölüm · Çalan Koli` geçmeli. Kalıp tutmazsa site eski bölümde kalır.

## Bilmen gerekenler
- Kontrol 15 dakikada bir yapılır; GitHub yoğunken gecikebilir. Hemen istersen **Actions → Siteyi guncelle → Run workflow**.
- Oylama her gün 09:00'da kapanır. Akşam 9 için `config.js` → `closeHour: 21`.
- Yorumlarda herkesin son oyu sayılır. İki seçeneği birden yazan sayılmaz, yanıtlar sayılmaz.
- Site oylaması cihaz başına bir oydur; gizli sekmeyle aşılabilir.
