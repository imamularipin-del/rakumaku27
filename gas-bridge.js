/* gas-bridge.js
 * Pengganti google.script.run agar index.html bisa jalan di Cloudflare Pages
 * dan tetap memanggil fungsi di Google Apps Script lewat HTTP (fetch).
 */
(function () {
  var GAS_URL = "https://script.google.com/macros/s/AKfycbxKBw1ydsLgtD00TY2XSo7wnqA8bLKDRX7d-I04V8g-uXPDSQ6BZgEwaUWR8zEp3oRe/exec";

  // Fungsi yang di server memeriksa identitas: ID pengguna dikirim sebagai argumen PERTAMA.
  var BUTUH_ID = {
    getAllSiswa: 1, addSiswa: 1, updateSiswa: 1, deleteSiswa: 1, processUploadSiswa: 1,
    tambahMapel: 1, hapusMapel: 1, clearIsiMapel: 1, syncDataSiswaToMapel: 1, processUploadData: 1,
    saveBatchNilai: 1, saveOrUpdateData: 1, getSiswaByKelas: 1, exportExcel: 1,
    getRaporSiswa: 1, ambilDataLegerDb: 1, getChartData: 1, getInfografisNilai: 1, getInfografisAbsensi: 1,
    getMapelPesananGuru: 1, getPesanMapel: 1,
    getAllUsers: 1, updateUser: 1, deleteUser: 1, saveAllUsers: 1,
    processUploadIdentitas: 1, updateIdentitasSekolah: 1, updateAppInfo: 1,
    logUserAccess: 1
  };

  function makeRunner(onOk, onFail) {
    var runner = {
      withSuccessHandler: function (fn) { return makeRunner(fn, onFail); },
      withFailureHandler: function (fn) { return makeRunner(onOk, fn); },
      withUserObject: function () { return runner; }
    };
    return new Proxy(runner, {
      get: function (target, name) {
        if (name in target) return target[name];
        if (typeof name !== "string") return undefined;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          if (BUTUH_ID[name]) {
            var uid = "";
            try { uid = localStorage.getItem("userId") || ""; } catch (e) { uid = ""; }
            args.unshift(uid);
          }
          fetch(GAS_URL, {
            method: "POST",
            // text/plain = "simple request", tidak memicu preflight CORS
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ fn: name, args: args }),
            redirect: "follow"
          })
            .then(function (r) { return r.json(); })
            .then(function (res) {
              if (res && res.ok) { if (onOk) onOk(res.result); }
              else { throw new Error((res && res.error) || "Server error"); }
            })
            .catch(function (err) {
              if (onFail) onFail(err);
              else console.error("[GAS] " + name + " gagal:", err);
            });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = { run: makeRunner(null, null) };
})();
