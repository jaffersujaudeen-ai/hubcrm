const PREFIX = 'unhub_crm_v1_'
export const readStore = (key, fallback = []) => {
  try { const value = localStorage.getItem(PREFIX + key); return value ? JSON.parse(value) : fallback }
  catch { return fallback }
}
export const writeStore = (key, value) => localStorage.setItem(PREFIX + key, JSON.stringify(value))
export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`
export const exportBackup = () => {
  const data = Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).map(k => [k, localStorage.getItem(k)]))
  const blob = new Blob([JSON.stringify({ app:'UN Digital Hub CRM', version:1, exportedAt:new Date().toISOString(), data }, null, 2)], {type:'application/json'})
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `un-digital-hub-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href)
}
export const importBackup = file => new Promise((resolve,reject) => {
  const reader = new FileReader()
  reader.onload = () => { try { const backup=JSON.parse(reader.result); if(!backup.data) throw new Error('Invalid backup'); Object.entries(backup.data).forEach(([k,v])=>{if(k.startsWith(PREFIX)) localStorage.setItem(k,v)}); resolve(true) } catch(e){reject(e)} }
  reader.onerror=reject; reader.readAsText(file)
})