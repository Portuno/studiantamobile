package expo.modules.destinos

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

class DestinosPackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(object : ReactActivityLifecycleListener {
      override fun onCreate(activity: Activity?, savedInstanceState: Bundle?) = anotar(activity?.intent)
      override fun onNewIntent(intent: Intent?): Boolean {
        anotar(intent)
        return false
      }
    })

  private fun anotar(intent: Intent?) {
    Elegido.id = intent?.getStringExtra(Intent.EXTRA_SHORTCUT_ID)
  }
}
