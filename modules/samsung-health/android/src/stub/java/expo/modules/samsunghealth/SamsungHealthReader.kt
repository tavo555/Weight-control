package expo.modules.samsunghealth

import android.app.Activity
import android.content.Context
import expo.modules.kotlin.exception.CodedException

/** Stands in for the reader in a build without the SDK, so the app can say what is missing. */
@Suppress("UNUSED_PARAMETER", "RedundantSuspendModifier")
class SamsungHealthReader(context: Context) {
  suspend fun access(): List<String> = throw notLinked()

  suspend fun requestAccess(activity: Activity): List<String> = throw notLinked()

  suspend fun readDailyActivity(startDay: String, endDay: String): List<Map<String, Any?>> =
    throw notLinked()

  suspend fun readBodyComposition(startMs: Double, endMs: Double): List<Map<String, Any?>> =
    throw notLinked()

  private fun notLinked() =
    CodedException("ERR_SAMSUNG_HEALTH_NOT_LINKED", "Built without the Samsung Health SDK", null)

  companion object {
    const val LINKED = false
  }
}
