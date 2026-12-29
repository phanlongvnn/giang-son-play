// Same public Cloudflare endpoints for the official site and the legacy bookmark.
const site = 'https://giangson.pages.dev'
const root = location.origin === site ? '/api/' : site + '/api/'
export async function metrics(name, data) {
  const options = {credentials:'omit', cache:'no-store', referrerPolicy:'origin'}
  if (name === 'stats') {
    name = 'summary'
  } else {
    if (name !== 'play' && name !== 'progress') throw Error('Unknown metric')
    options.method = 'POST'
    options.keepalive = true
    options.body = JSON.stringify(data)
  }
  const response = await fetch(root + 'gs-' + name, options)
  if (!response.ok) throw Error('Metrics HTTP ' + response.status)
  return response.json()
}
