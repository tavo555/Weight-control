package expo.modules.samsunghealth

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SamsungHealthModule : Module() {
  private val reader by lazy {
    SamsungHealthReader(
      appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()
    )
  }

  override fun definition() = ModuleDefinition {
    Name("SamsungHealth")

    Function("isLinked") {
      SamsungHealthReader.LINKED
    }

    AsyncFunction("getAccess") Coroutine { ->
      reader.access()
    }

    AsyncFunction("requestAccess") Coroutine { ->
      reader.requestAccess(appContext.currentActivity ?: throw Exceptions.MissingActivity())
    }

    AsyncFunction("readDailyActivity") Coroutine { startDay: String, endDay: String ->
      reader.readDailyActivity(startDay, endDay)
    }

    AsyncFunction("readBodyComposition") Coroutine { startMs: Double, endMs: Double ->
      reader.readBodyComposition(startMs, endMs)
    }
  }
}
