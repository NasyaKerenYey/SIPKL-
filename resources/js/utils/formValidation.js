export function formatPhone62(value, options = {}) {
  const { keepPrefix = false } = options;
  let digits = String(value ?? "").replace(/\D/g, "");

  if (digits.startsWith("62")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  digits = digits.slice(0, 13);

  if (!digits) {
    return keepPrefix ? "+62 " : "";
  }

  return keepPrefix ? `+62 ${digits}` : `+62${digits}`;
}

export function validatePhone62(value, options = {}) {
  const {
    required = false,
    label = "Nomor telepon",
    mustStartWith8 = false,
    minDigits = 9,
    maxDigits = 13,
  } = options;

  const digits = String(value ?? "").replace(/\D/g, "");
  let local = digits;

  if (digits.startsWith("62")) {
    local = digits.slice(2);
  } else if (digits.startsWith("0")) {
    local = digits.slice(1);
  }

  if (!local) {
    return required ? `${label} wajib diisi.` : "";
  }

  if (mustStartWith8 && !local.startsWith("8")) {
    return `${label} harus diawali angka 8 setelah +62 (contoh: +62 812...).`;
  }

  if (local.length < minDigits) {
    return `${label} minimal ${minDigits} digit setelah +62.`;
  }

  if (local.length > maxDigits) {
    return `${label} maksimal ${maxDigits} digit setelah +62.`;
  }

  return "";
}
