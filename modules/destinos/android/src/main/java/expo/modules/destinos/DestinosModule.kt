package expo.modules.destinos

import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.view.textclassifier.TextClassifier
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class Destino : Record {
  @Field val id: String = ""
  @Field val nombre: String = ""
}

/** El destino que eligió en la hoja de compartir, hasta que la app lo toma. */
internal object Elegido {
  @Volatile var id: String? = null
}

class DestinosModule : Module() {
  private val contexto: Context? get() = appContext.reactContext
  private val portapapeles get() = contexto?.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager

  override fun definition() = ModuleDefinition {
    Name("Destinos")

    Function("publicar") { destinos: List<Destino> ->
      val c = contexto ?: return@Function
      val ids = destinos.map { it.id }.toSet()
      // Los cofres borrados dejan de ofrecerse.
      val viejos = ShortcutManagerCompat.getDynamicShortcuts(c).map { it.id }.filter { it !in ids }
      if (viejos.isNotEmpty()) ShortcutManagerCompat.removeLongLivedShortcuts(c, viejos)
      destinos.forEachIndexed { i, d ->
        val abrir = Intent(Intent.ACTION_VIEW, Uri.parse(if (d.id.startsWith("cofre:")) "studianta://cofre/${d.id.removePrefix("cofre:")}" else "studianta://")).setPackage(c.packageName)
        val s = ShortcutInfoCompat.Builder(c, d.id)
          .setShortLabel(d.nombre)
          .setLongLabel(if (d.id == "album") "Studianta" else "${d.nombre} · Studianta")
          .setIcon(IconCompat.createWithResource(c, c.applicationInfo.icon))
          .setIntent(abrir)
          .setCategories(setOf("com.studianta.movil.GUARDAR"))
          .setLongLived(true)
          .setRank(i)
          .build()
        ShortcutManagerCompat.pushDynamicShortcut(c, s)
      }
    }
    Function("destino") {
      val id = Elegido.id
      Elegido.id = null
      return@Function id
    }
    Function("usado") { id: String ->
      contexto?.let { ShortcutManagerCompat.reportShortcutUsed(it, id) }
      return@Function
    }
    // Solo mira la descripción: Android no avisa «pegó del portapapeles» y la app no lee nada sin que ella toque.
    Function("copiado") {
      val d = portapapeles?.primaryClipDescription
      if (d == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function 0.0
      val enlace = d.classificationStatus == ClipDescription.CLASSIFICATION_COMPLETE && d.getConfidenceScore(TextClassifier.TYPE_URL) > 0.5f
      return@Function if (enlace) d.timestamp.toDouble() else 0.0
    }
    Function("pegar") {
      val clip = portapapeles?.primaryClip
      return@Function if (clip != null && clip.itemCount > 0) clip.getItemAt(0).coerceToText(contexto).toString() else ""
    }
  }
}
