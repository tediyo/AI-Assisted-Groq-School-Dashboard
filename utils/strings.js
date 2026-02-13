export function cleanXMLTags(str) {
  if (!str) return str
  return String(str).replace(/<[^>]+>/g, '').trim()
}







