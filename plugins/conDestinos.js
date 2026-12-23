// Le dice a Android dónde están los destinos para compartir (modules/destinos/…/res/xml/destinos.xml).
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins')
module.exports = (config) => withAndroidManifest(config, (c) => {
  const a = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults)
  const n = 'android.app.shortcuts'
  a['meta-data'] = [...(a['meta-data'] ?? []).filter((m) => m.$['android:name'] !== n), { $: { 'android:name': n, 'android:resource': '@xml/destinos' } }]
  return c
})
