// ============================================================
// script.js — KasirKu Point of Sale System
// Setiap baris kode disertai komentar penjelasan detail
// ============================================================

// ---- KONSTANTA & KONFIGURASI ----

// Tarif PPN (Pajak Pertambahan Nilai) Indonesia = 11%
// Angka ini digunakan untuk menghitung pajak: pajak = subtotal × TAX_RATE
const TAX_RATE = 0.11;

// ---- PENGAMBILAN ELEMEN DOM ----
// document.getElementById(...) mencari elemen HTML berdasarkan atribut id-nya
// Hasilnya disimpan di variabel agar tidak perlu query ulang setiap saat

// Input nama barang dari pengguna
const inputName = document.getElementById("itemName");

// Input harga satuan barang (dalam Rupiah)
const inputPrice = document.getElementById("itemPrice");

// Input jumlah/kuantitas barang
const inputQty = document.getElementById("itemQty");

// Tombol tambah (+) dan kurang (-) untuk kuantitas
const btnPlus = document.getElementById("qtyPlus");
const btnMinus = document.getElementById("qtyMinus");

// Tombol utama untuk menambah barang ke keranjang
const btnAdd = document.getElementById("btnAdd");

// Wadah (container) daftar keranjang belanja di DOM
const cartList = document.getElementById("cartList");

// Elemen teks "keranjang kosong" yang muncul saat belum ada item
const cartEmpty = document.getElementById("cartEmpty");

// Input nominal uang yang dibayarkan pelanggan
const payAmount = document.getElementById("payAmount");

// Tombol untuk memproses pembayaran dan menghitung kembalian
const btnPay = document.getElementById("btnPay");

// Tombol reset untuk memulai transaksi baru
const btnReset = document.getElementById("btnReset");

// Elemen struk: daftar item di struk cetak
const receiptItems = document.getElementById("receiptItems");

// Elemen struk: nilai subtotal (sebelum pajak)
const receiptSubtotal = document.getElementById("receiptSubtotal");

// Elemen struk: nilai pajak (PPN)
const receiptTax = document.getElementById("receiptTax");

// Elemen struk: nilai total akhir (subtotal + pajak)
const receiptTotal = document.getElementById("receiptTotal");

// Elemen struk: tanggal & waktu transaksi
const receiptDate = document.getElementById("receiptDate");

// Div pembungkus hasil kembalian (awalnya disembunyikan)
const changeResult = document.getElementById("changeResult");

// Elemen teks yang menampilkan nominal uang bayar di struk
const displayPay = document.getElementById("displayPay");

// Elemen teks yang menampilkan nominal kembalian di struk
const displayChange = document.getElementById("displayChange");

// Elemen pesan ucapan terima kasih setelah pembayaran
const thankYou = document.getElementById("thankYou");

// Elemen tanggal di header aplikasi
const headerDate = document.getElementById("headerDate");

// Elemen notifikasi toast (muncul sementara di bawah layar)
const toast = document.getElementById("toast");

// ---- ARRAY DATA KERANJANG ----

// cart adalah array utama yang menyimpan semua barang yang telah ditambahkan
// Setiap elemen adalah objek: { id, name, price, qty, subtotal }
let cart = [];

// Penghitung id unik untuk setiap item di keranjang
// Bertambah +1 setiap kali item baru ditambahkan
let itemIdCounter = 0;

// ---- FUNGSI UTILITAS ----

// Fungsi formatRupiah: mengubah angka menjadi format mata uang Rupiah
// Contoh: formatRupiah(15000) → "Rp 15.000"
// Parameter: angka (Number)
// Return: string terformat
function formatRupiah(angka) {
  // Intl.NumberFormat adalah API bawaan JS untuk format angka sesuai lokal
  // 'id-ID' = lokal Indonesia (gunakan titik sebagai pemisah ribuan)
  // style: 'currency' → tambahkan simbol mata uang
  // currency: 'IDR' → Rupiah Indonesia
  // maximumFractionDigits: 0 → tidak ada angka desimal
  return new Intl.NumberFormat("id-ID", {
    style: "currency", // tampilkan sebagai mata uang
    currency: "IDR", // kode mata uang Rupiah
    maximumFractionDigits: 0, // bulatkan ke satuan (tanpa sen)
  }).format(angka); // terapkan ke nilai angka
}

// Fungsi showToast: menampilkan notifikasi sementara di bawah layar
// Parameter: pesan (string), jenis ('success'|'error'|'info'), durasi (ms)
function showToast(pesan, jenis = "info", durasi = 2500) {
  // Isi teks toast dengan pesan yang diterima
  toast.textContent = pesan;

  // Hapus semua class jenis sebelumnya agar tidak tumpang tindih
  toast.classList.remove("success", "error", "info");

  // Tambahkan class jenis baru ('success', 'error', atau 'info')
  // Class ini menentukan warna border dan teks toast
  toast.classList.add(jenis);

  // Tambahkan class 'show' untuk memicu animasi muncul (lihat CSS .toast.show)
  toast.classList.add("show");

  // setTimeout: sembunyikan toast setelah `durasi` milidetik
  setTimeout(() => {
    // Hapus class 'show' → toast menghilang via transisi CSS opacity
    toast.classList.remove("show");
  }, durasi);
}

// Fungsi updateDateTime: memperbarui tampilan tanggal & waktu di header dan struk
function updateDateTime() {
  // Buat objek Date baru yang berisi waktu saat ini
  const now = new Date();

  // Opsi format untuk tanggal panjang (header)
  const opsiHeader = {
    weekday: "long", // nama hari (Senin, Selasa, dst.)
    year: "numeric", // tahun 4 digit
    month: "long", // nama bulan (Januari, dst.)
    day: "numeric", // tanggal (1-31)
  };

  // Opsi format untuk jam (HH:MM:SS)
  const opsiJam = {
    hour: "2-digit", // jam 2 digit (08, 14, dst.)
    minute: "2-digit", // menit 2 digit
    second: "2-digit", // detik 2 digit
    hour12: false, // gunakan format 24 jam
  };

  // Format tanggal menggunakan lokal Indonesia ('id-ID')
  const tanggal = now.toLocaleDateString("id-ID", opsiHeader);

  // Format jam menggunakan lokal Indonesia
  const jam = now.toLocaleTimeString("id-ID", opsiJam);

  // Tampilkan di header: tanggal baris pertama, jam baris kedua
  // innerHTML memungkinkan tag HTML di dalamnya (<br>)
  headerDate.innerHTML = `${tanggal}<br>${jam}`;

  // Tampilkan di struk dengan format lebih singkat
  receiptDate.textContent = `${now.toLocaleDateString("id-ID")} ${jam}`;
}

// ---- FUNGSI KALKULASI UTAMA ----

// Fungsi hitungTotal: menghitung subtotal, pajak, dan total dari array cart
// Return: objek { subtotal, pajak, total }
function hitungTotal() {
  // Array.reduce() melakukan iterasi semua item dan mengakumulasi nilainya
  // acc = accumulator (nilai yang terus dijumlahkan)
  // item = elemen cart saat ini
  // 0 = nilai awal accumulator
  const subtotal = cart.reduce((acc, item) => {
    // Rumus subtotal per item: harga × qty
    // Tambahkan hasil ke accumulator
    return acc + item.subtotal;
  }, 0); // mulai dari 0

  // Rumus pajak: pajak = subtotal × tarif PPN (0.11)
  // Math.round() untuk membulatkan ke angka bulat terdekat
  const pajak = Math.round(subtotal * TAX_RATE);

  // Rumus total akhir: total = subtotal + pajak
  const total = subtotal + pajak;

  // Kembalikan ketiga nilai sebagai satu objek
  return { subtotal, pajak, total };
}

// ---- FUNGSI RENDER DOM ----

// Fungsi renderCart: memperbarui tampilan daftar keranjang di DOM
function renderCart() {
  // Jika keranjang kosong (panjang array = 0), tampilkan pesan kosong
  if (cart.length === 0) {
    // Tampilkan elemen "keranjang kosong" (mengubah display menjadi 'block')
    cartEmpty.style.display = "block";

    // Bersihkan semua isi cartList kecuali elemen cartEmpty itu sendiri
    // Iterasi anak-anak cartList dari belakang agar aman saat menghapus
    while (cartList.firstChild && cartList.firstChild !== cartEmpty) {
      cartList.removeChild(cartList.firstChild); // hapus anak pertama
    }

    // Hentikan eksekusi fungsi (tidak perlu render item)
    return;
  }

  // Jika ada item, sembunyikan pesan "keranjang kosong"
  cartEmpty.style.display = "none";

  // Bersihkan seluruh isi cartList sebelum merender ulang
  // innerHTML = '' menghapus semua child element di dalam elemen tersebut
  cartList.innerHTML = "";

  // Iterasi setiap item dalam array cart menggunakan forEach
  cart.forEach((item) => {
    // Buat elemen div baru untuk satu baris item keranjang
    const div = document.createElement("div");

    // Tambahkan class CSS 'cart-item' ke div yang baru dibuat
    div.classList.add("cart-item");

    // Simpan id item sebagai atribut data-id di DOM
    // Berguna untuk tombol hapus agar tahu item mana yang dihapus
    div.dataset.id = item.id;

    // Isi div dengan HTML template menggunakan template literal
    // item.name = nama barang, item.qty = kuantitas, item.price = harga satuan
    // formatRupiah() digunakan untuk menampilkan angka dalam format Rupiah
    div.innerHTML = `
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-detail">${item.qty} × ${formatRupiah(item.price)}</div>
      </div>
      <div class="cart-item-price">${formatRupiah(item.subtotal)}</div>
      <button class="cart-item-delete" data-id="${item.id}" title="Hapus item">✕</button>
    `;

    // Masukkan div item ke dalam cartList di DOM
    cartList.appendChild(div);
  });
}

// Fungsi renderReceipt: memperbarui tampilan struk di panel kanan
function renderReceipt() {
  // Panggil hitungTotal() untuk mendapatkan subtotal, pajak, dan total terkini
  const { subtotal, pajak, total } = hitungTotal();

  // Jika keranjang kosong, tampilkan placeholder di struk
  if (cart.length === 0) {
    // innerHTML = ubah isi elemen ke template placeholder
    receiptItems.innerHTML =
      '<p class="receipt-placeholder">— Belum ada barang —</p>';
  } else {
    // Gunakan Array.map() untuk mengubah setiap item cart menjadi string HTML
    // Lalu .join('') untuk menggabungkan semua string tanpa pemisah
    receiptItems.innerHTML = cart
      .map(
        (item) => `
      <div class="receipt-item-row">
        <div class="receipt-item-left">
          <div class="receipt-item-name">${item.name}</div>
          <div class="receipt-item-sub">${item.qty} × ${formatRupiah(item.price)}</div>
        </div>
        <div class="receipt-item-total">${formatRupiah(item.subtotal)}</div>
      </div>
    `,
      )
      .join(""); // gabungkan semua baris HTML menjadi satu string
  }

  // Tampilkan nilai subtotal yang sudah diformat ke elemen DOM
  receiptSubtotal.textContent = formatRupiah(subtotal);

  // Tampilkan nilai pajak yang sudah diformat ke elemen DOM
  receiptTax.textContent = formatRupiah(pajak);

  // Tampilkan nilai total yang sudah diformat ke elemen DOM
  receiptTotal.textContent = formatRupiah(total);
}

// ---- FUNGSI TAMBAH ITEM ----

// Fungsi tambahItem: memvalidasi input lalu menambahkan item baru ke cart
function tambahItem() {
  // Ambil nilai input nama, potong spasi di awal/akhir dengan .trim()
  const nama = inputName.value.trim();

  // Konversi nilai input harga ke angka float (parseFloat)
  // Bisa desimal: 2500.5 → valid
  const harga = parseFloat(inputPrice.value);

  // Konversi nilai input qty ke bilangan bulat (parseInt, basis 10)
  const qty = parseInt(inputQty.value, 10);

  // Validasi 1: nama tidak boleh kosong
  if (!nama) {
    showToast("⚠️ Nama barang tidak boleh kosong!", "error"); // tampilkan toast error
    inputName.focus(); // fokuskan kursor ke input nama
    return; // hentikan eksekusi (jangan tambah item)
  }

  // Validasi 2: harga harus berupa angka dan tidak boleh negatif atau nol
  // isNaN() = true jika bukan angka; harga <= 0 = tidak valid
  if (isNaN(harga) || harga <= 0) {
    showToast("⚠️ Harga harus lebih dari 0!", "error"); // toast error
    inputPrice.focus(); // fokuskan kursor ke input harga
    return; // hentikan eksekusi
  }

  // Validasi 3: qty harus bilangan bulat positif minimal 1
  if (isNaN(qty) || qty < 1) {
    showToast("⚠️ Jumlah minimal 1!", "error"); // toast error
    inputQty.focus(); // fokuskan kursor ke input qty
    return; // hentikan eksekusi
  }

  // Buat objek item baru yang akan disimpan di array cart
  const itemBaru = {
    id: itemIdCounter++, // ID unik, lalu increment counter untuk item berikutnya
    name: nama, // nama barang dari input
    price: harga, // harga satuan dari input
    qty: qty, // kuantitas dari input
    subtotal: harga * qty, // rumus subtotal: harga satuan × jumlah barang
  };

  // Tambahkan itemBaru ke akhir array cart menggunakan .push()
  cart.push(itemBaru);

  // Perbarui tampilan keranjang dengan item baru
  renderCart();

  // Perbarui tampilan struk dengan data terbaru
  renderReceipt();

  // Sembunyikan area kembalian karena total berubah, harus bayar ulang
  changeResult.style.display = "none";

  // Kosongkan input agar siap untuk input barang berikutnya
  inputName.value = ""; // reset nama
  inputPrice.value = ""; // reset harga
  inputQty.value = 1; // reset qty ke default 1

  // Tampilkan notifikasi sukses dengan nama barang yang baru ditambahkan
  showToast(`✅ "${nama}" ditambahkan ke keranjang`, "success");

  // Fokuskan kursor kembali ke input nama untuk memudahkan input barang berikutnya
  inputName.focus();
}

// ---- FUNGSI HAPUS ITEM ----

// Fungsi hapusItem: menghapus item dari cart berdasarkan id-nya
// Parameter: id (number) — id unik item yang akan dihapus
function hapusItem(id) {
  // Konversi id ke Number (karena dataset.id menyimpannya sebagai string)
  const idAngka = Number(id);

  // Cari nama item sebelum dihapus (untuk pesan toast)
  // Array.find() mengembalikan item pertama yang cocok dengan kondisi
  const itemDihapus = cart.find((item) => item.id === idAngka);

  // Array.filter() membuat array BARU yang hanya berisi item dengan id ≠ idAngka
  // Ini berarti item dengan id yang cocok otomatis "terhapus" dari array baru
  cart = cart.filter((item) => item.id !== idAngka);

  // Render ulang keranjang setelah penghapusan
  renderCart();

  // Render ulang struk setelah penghapusan
  renderReceipt();

  // Sembunyikan hasil kembalian karena total sudah berubah
  changeResult.style.display = "none";

  // Kosongkan input uang bayar agar tidak membingungkan
  payAmount.value = "";

  // Tampilkan notifikasi bahwa item berhasil dihapus
  showToast(`🗑️ "${itemDihapus.name}" dihapus`, "info");
}

// ---- FUNGSI PROSES PEMBAYARAN ----

// Fungsi prosesBayar: menghitung kembalian dan menampilkan hasilnya
function prosesBayar() {
  // Validasi: keranjang harus ada isinya
  if (cart.length === 0) {
    showToast("⚠️ Keranjang masih kosong!", "error"); // peringatkan pengguna
    return; // hentikan eksekusi
  }

  // Ambil nilai uang bayar dari input dan konversi ke float
  const uangBayar = parseFloat(payAmount.value);

  // Validasi: uang bayar harus berupa angka positif
  if (isNaN(uangBayar) || uangBayar <= 0) {
    showToast("⚠️ Masukkan nominal uang bayar!", "error"); // toast error
    payAmount.focus(); // fokuskan kursor ke input bayar
    return; // hentikan eksekusi
  }

  // Ambil total akhir (sudah termasuk pajak) dari fungsi hitungTotal()
  // Destructuring: hanya mengambil properti 'total' dari objek hasil
  const { total } = hitungTotal();

  // Validasi: uang bayar tidak boleh kurang dari total belanja
  if (uangBayar < total) {
    // Hitung kekurangan: selisih antara total dan uang yang dibayarkan
    const kurang = total - uangBayar;

    // Tampilkan toast error beserta jumlah kekurangan yang diformat
    showToast(`⚠️ Uang kurang ${formatRupiah(kurang)}!`, "error");

    // Fokus ke input bayar agar pengguna mudah mengganti nilai
    payAmount.focus();

    // Hentikan eksekusi
    return;
  }

  // KALKULASI KEMBALIAN
  // Rumus: kembalian = uang bayar − total belanja (termasuk pajak)
  // Math.round() membulatkan ke nilai integer terdekat (hindari floating point)
  const kembalian = Math.round(uangBayar - total);

  // ---- UPDATE DOM: tampilkan hasil pembayaran di struk ----

  // Tampilkan nominal uang yang dibayar di elemen displayPay
  displayPay.textContent = formatRupiah(uangBayar);

  // Tampilkan nominal kembalian di elemen displayChange
  displayChange.textContent = formatRupiah(kembalian);

  // Tentukan pesan ucapan terima kasih berdasarkan kondisi kembalian
  if (kembalian === 0) {
    // Jika uang pas (tidak ada kembalian), tampilkan pesan khusus
    thankYou.textContent = "🎉 Uang pas! Terima kasih!";
  } else {
    // Jika ada kembalian, tampilkan pesan standar
    thankYou.textContent = "✅ Pembayaran berhasil! Terima kasih!";
  }

  // Tampilkan div changeResult dengan mengubah display dari 'none' ke 'block'
  // Div ini berisi baris uang bayar, kembalian, dan ucapan terima kasih
  changeResult.style.display = "block";

  // Tampilkan notifikasi sukses di toast
  showToast("💰 Pembayaran berhasil diproses!", "success");
}

// ---- FUNGSI RESET TRANSAKSI ----

// Fungsi resetTransaksi: mengosongkan semua data dan tampilan untuk transaksi baru
function resetTransaksi() {
  // Kosongkan array cart → hapus semua item dari memori
  cart = [];

  // Reset counter id ke 0 untuk memulai penomoran baru
  itemIdCounter = 0;

  // Kosongkan semua field input barang
  inputName.value = ""; // reset nama
  inputPrice.value = ""; // reset harga
  inputQty.value = 1; // reset qty ke default

  // Kosongkan field input uang bayar
  payAmount.value = "";

  // Sembunyikan area kembalian (set display ke 'none')
  changeResult.style.display = "none";

  // Render ulang keranjang (akan menampilkan "keranjang kosong")
  renderCart();

  // Render ulang struk (akan mereset semua nilai ke Rp 0)
  renderReceipt();

  // Tampilkan notifikasi bahwa transaksi baru telah dimulai
  showToast("🔄 Transaksi baru dimulai", "info");

  // Fokuskan kursor ke input nama barang agar siap input
  inputName.focus();
}

// ---- EVENT LISTENERS ----

// Tombol "+" untuk menambah kuantitas
btnPlus.addEventListener("click", () => {
  // Konversi nilai input qty saat ini ke integer (parseInt)
  const nilaiSekarang = parseInt(inputQty.value, 10);

  // Tambahkan 1 ke nilai saat ini
  // Hasil dikonversi ke string karena .value adalah string
  inputQty.value = nilaiSekarang + 1;
});

// Tombol "−" untuk mengurangi kuantitas
btnMinus.addEventListener("click", () => {
  // Konversi nilai input qty saat ini ke integer
  const nilaiSekarang = parseInt(inputQty.value, 10);

  // Pastikan qty tidak bisa kurang dari 1 (minimal 1 barang)
  // Math.max(1, ...) memastikan nilai minimal adalah 1
  inputQty.value = Math.max(1, nilaiSekarang - 1);
});

// Tombol "Tambah ke Keranjang" → panggil fungsi tambahItem()
btnAdd.addEventListener("click", tambahItem);

// Event listener khusus untuk mendukung shortcut keyboard Enter
// Saat pengguna menekan Enter di input nama atau harga, otomatis tambah item
inputName.addEventListener("keydown", (e) => {
  // e.key === 'Enter' → cek apakah tombol yang ditekan adalah Enter
  if (e.key === "Enter") tambahItem(); // jika ya, panggil tambahItem
});

inputPrice.addEventListener("keydown", (e) => {
  // Sama seperti di atas, Enter di input harga juga memicu tambahItem
  if (e.key === "Enter") tambahItem();
});

// Event delegation untuk tombol hapus item di keranjang
// Kita pasang listener di cartList (parent) bukan di masing-masing tombol
// Ini efisien karena tombol hapus dibuat dinamis (bertambah/berkurang)
cartList.addEventListener("click", (e) => {
  // e.target = elemen yang diklik oleh pengguna
  // .closest('.cart-item-delete') → cari elemen terdekat dengan class tersebut
  // Berguna jika pengguna klik ikon di dalam tombol (bukan tombolnya langsung)
  const tombolHapus = e.target.closest(".cart-item-delete");

  // Jika klik terjadi pada tombol hapus (bukan area lain)
  if (tombolHapus) {
    // Ambil id dari atribut data-id pada tombol yang diklik
    const id = tombolHapus.dataset.id;

    // Panggil fungsi hapusItem dengan id yang didapat
    hapusItem(id);
  }
});

// Tombol "Proses Pembayaran" → panggil fungsi prosesBayar()
btnPay.addEventListener("click", prosesBayar);

// Shortcut Enter di input uang bayar → langsung proses bayar
payAmount.addEventListener("keydown", (e) => {
  // Cek apakah tombol yang ditekan adalah Enter
  if (e.key === "Enter") prosesBayar(); // panggil prosesBayar
});

// Tombol "Transaksi Baru" → panggil fungsi resetTransaksi()
btnReset.addEventListener("click", resetTransaksi);

// ---- INISIALISASI APLIKASI ----

// Panggil updateDateTime() sekali saat halaman pertama kali dimuat
// Ini menampilkan tanggal & waktu saat ini di header dan struk
updateDateTime();

// setInterval: panggil updateDateTime() setiap 1000ms (1 detik)
// Membuat jam di header berjalan real-time seperti jam digital
setInterval(updateDateTime, 1000);

// Render keranjang kosong saat pertama kali (tampilkan placeholder)
renderCart();

// Render struk kosong saat pertama kali (tampilkan Rp 0 di semua total)
renderReceipt();

// Fokuskan kursor ke input nama saat halaman dibuka
// Pengguna langsung bisa mengetik tanpa klik dulu
inputName.focus();
