export const statuses = {
  new: 'Belum dihubungi', sent: 'Sudah dikirim', replied: 'Ada balasan', followup: 'Perlu follow-up',
  interested: 'Tertarik', declined: 'Menolak', skip: 'Lewati',
};
export const modes = { catalog: 'Katalog Inggris', id: 'Katalog Indonesia', demo: 'Demo pilihan' };
export const contacted = row => !['new', 'skip'].includes(row.status);

export function linkFor(profile, mode) {
  const root = 'https://www.meraphi.online/';
  if (mode === 'demo') return root + 'id/katalog/' + profile.catalog.slug + '/';
  return root + (mode === 'id' ? 'id/katalog/' : 'concepts/') + '#' + profile.catalog.group;
}
export function passage(profile, mode) {
  return (mode === 'demo' ? profile.catalog.demo : profile.catalog.intro) + '\n' + linkFor(profile, mode);
}
export function switchLink(profile, message, mode) {
  const block = Object.keys(modes).map(key => passage(profile, key)).find(s => message.includes(s));
  if (block) return message.replace(block, () => passage(profile, mode));
  const url = Object.keys(modes).map(key => linkFor(profile, key)).find(s => message.includes(s));
  return url ? message.replace(url, linkFor(profile, mode)) : null;
}
