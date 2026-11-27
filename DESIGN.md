# DESIGN.md - easyauth

## Identity & Mood
- **Product**: easyauth (Browser Extension TOTP Authenticator)
- **Visual Language**: Neo-Brutalism utilitarian. Tegas, taktil, kontras tinggi, tanpa dekorasi lembut atau gradasi.
- **Dial**: `ENERGY 2 / RHYTHM 2 / MOTION 1`

## Color Palette (dari referensi palet pengguna)
- **Outer Frame**: `#9D6BFF` (ungu bingkai popup)
- **Inner Canvas**: `#D4FF00` (acid lime green dengan border `2px solid #23263A` dan shadow `3px 3px 0 #23263A`)
- **Surface**: `#FDF8E1` (warm cream untuk kartu & panel)
- **Ink, Border & Shadow**: `#23263A` (deep navy)
- **Muted Ink**: `#474B66`
- **Accent**: `#FF7A7A` (coral pink untuk tombol utama & salin OTP)
- **Accent Hover**: `#FF9130` (warm orange)
- **Hover Surface**: `#F3ECC8`
- **Error**: `#B91C1C`

## Typography (R-06)
- **Font Utama (`--font-sans`)**: `"Poppins", "Segoe UI", system-ui, sans-serif` — dipakai untuk seluruh UI, judul, input, timer, dan kode OTP sesuai arahan pemilik produk, dipadukan dengan bobot tebal (`700`/`800`) agar tetap tegas pada gaya Neo-Brutalism.
- **Hierarchy**:
  - Header title: `16px`, weight `800`, uppercase dengan tracking `0.02em`.
  - OTP digits: `18px`, weight `700`, `font-variant-numeric: tabular-nums`.
  - Labels & timers: `12px`, weight `600`, `tabular-nums` pada sisa detik.

## Shape, Borders & Elevation (R-11)
- **Border**: `2px solid #23263A` pada kartu, panel, input, dan seluruh tombol.
- **Radius Hierarchy**:
  - Semua wadah (`.otp-card`, `.add-panel`, `.state-box`): `12px` (`--radius-card`).
  - Semua tombol (`.text-btn`, `.primary-btn`, `.copy-code-btn`, `.delete-btn`): `8px` (`--radius-btn`).
  - Input form (`.field input`): `6px` (`--radius-input`).
- **Hard Offset Shadow**: `3px 3px 0 #23263A` pada wadah kartu/panel dan `2px 2px 0 #23263A` pada seluruh tombol.
- **Tactile Motion (`MOTION 1`)**: Saat tombol ditekan (`:active`), elemen bergeser `translate(2px, 2px)` dan shadow menyusut menjadi `1px 1px 0` untuk memberi umpan balik fisik seperti tombol mekanikal.
