const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateUniqueClassCode(existingCodes: string[], length: number = 6): string {
  const existingSet = new Set(existingCodes.map((c) => c.toUpperCase()));
  for (let attempt = 0; attempt < 200; attempt++) {
    let code = '';
    for (let i = 0; i < length; i++) {
      const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
      code += CODE_ALPHABET[idx];
    }
    if (!existingSet.has(code)) {
      return code;
    }
  }
  throw new Error('Gagal menghasilkan kode kelas unik.');
}
