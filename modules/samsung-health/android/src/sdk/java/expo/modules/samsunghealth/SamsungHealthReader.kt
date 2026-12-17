package expo.modules.samsunghealth

import android.app.Activity
import android.content.Context
import com.samsung.android.sdk.health.data.HealthDataService
import com.samsung.android.sdk.health.data.HealthDataStore
import com.samsung.android.sdk.health.data.data.AggregatedData
import com.samsung.android.sdk.health.data.data.HealthDataPoint
import com.samsung.android.sdk.health.data.error.AuthorizationException
import com.samsung.android.sdk.health.data.error.HealthDataException
import com.samsung.android.sdk.health.data.error.ResolvablePlatformException
import com.samsung.android.sdk.health.data.permission.AccessType
import com.samsung.android.sdk.health.data.permission.Permission
import com.samsung.android.sdk.health.data.request.DataType
import com.samsung.android.sdk.health.data.request.DataTypes
import com.samsung.android.sdk.health.data.request.InstantTimeFilter
import com.samsung.android.sdk.health.data.request.LocalTimeFilter
import com.samsung.android.sdk.health.data.request.LocalTimeGroup
import com.samsung.android.sdk.health.data.request.LocalTimeGroupUnit
import com.samsung.android.sdk.health.data.request.Ordering
import expo.modules.kotlin.exception.CodedException
import java.time.Instant
import java.time.LocalDate

/** What the watch measures, read from Samsung Health itself. */
class SamsungHealthReader(private val context: Context) {
  private val store: HealthDataStore by lazy { HealthDataService.getStore(context) }

  /** One permission per kind of data, under the name JavaScript knows it by. */
  private val permissionByKind = mapOf(
    "ACTIVITY" to Permission.of(DataTypes.ACTIVITY_SUMMARY, AccessType.READ),
    "BODY_COMPOSITION" to Permission.of(DataTypes.BODY_COMPOSITION, AccessType.READ)
  )
  private val permissions = permissionByKind.values.toSet()

  /** The kinds of data the user lets the app read. */
  suspend fun access(): List<String> = guarded {
    kindsOf(store.getGrantedPermissions(permissions))
  }

  suspend fun requestAccess(activity: Activity): List<String> = guarded(activity) {
    kindsOf(store.requestPermissions(permissions, activity))
  }

  /** One entry per local day in [startDay, endDay); a figure Samsung Health lacks is null. */
  suspend fun readDailyActivity(startDay: String, endDay: String): List<Map<String, Any?>> = guarded {
    val filter = LocalTimeFilter.of(
      LocalDate.parse(startDay).atStartOfDay(),
      LocalDate.parse(endDay).atStartOfDay()
    )
    val group = LocalTimeGroup.of(LocalTimeGroupUnit.DAILY, 1)
    val active = store.aggregateData(
      DataType.ActivitySummaryType.TOTAL_ACTIVE_CALORIES_BURNED.requestBuilder
        .setLocalTimeFilterWithGroup(filter, group)
        .build()
    ).dataList
    val total = store.aggregateData(
      DataType.ActivitySummaryType.TOTAL_CALORIES_BURNED.requestBuilder
        .setLocalTimeFilterWithGroup(filter, group)
        .build()
    ).dataList

    val days = sortedMapOf<String, MutableMap<String, Any?>>()
    fun dayOf(data: AggregatedData<Float>): MutableMap<String, Any?> {
      val day = data.getStartLocalDateTime().toLocalDate().toString()
      return days.getOrPut(day) { mutableMapOf("day" to day, "activeKcal" to null, "totalKcal" to null) }
    }
    active.forEach { dayOf(it)["activeKcal"] = it.value?.toDouble() }
    total.forEach { dayOf(it)["totalKcal"] = it.value?.toDouble() }
    days.values.toList()
  }

  /** Every body composition measurement from startMs to endMs, oldest first. */
  suspend fun readBodyComposition(startMs: Double, endMs: Double): List<Map<String, Any?>> = guarded {
    val filter = InstantTimeFilter.of(
      Instant.ofEpochMilli(startMs.toLong()),
      Instant.ofEpochMilli(endMs.toLong())
    )
    val points = mutableListOf<HealthDataPoint>()
    var pageToken: String? = null
    var pages = 0
    do {
      val builder = DataTypes.BODY_COMPOSITION.readDataRequestBuilder
        .setInstantTimeFilter(filter)
        .setOrdering(Ordering.ASC)
      pageToken?.let { builder.setPageToken(it) }
      val response = store.readData(builder.build())
      points += response.dataList
      pageToken = response.pageToken
      pages += 1
    } while (!pageToken.isNullOrEmpty() && pages < MAX_PAGES)

    points.map { point ->
      mapOf(
        "uid" to point.uid,
        "recordedAt" to point.startTime.toEpochMilli().toDouble(),
        "weightKg" to point.getValue(DataType.BodyCompositionType.WEIGHT)?.toDouble(),
        "skeletalMuscleKg" to point.getValue(DataType.BodyCompositionType.SKELETAL_MUSCLE_MASS)?.toDouble(),
        "bodyWaterLiters" to point.getValue(DataType.BodyCompositionType.TOTAL_BODY_WATER)?.toDouble()
      )
    }
  }

  private fun kindsOf(granted: Set<Permission>) =
    permissionByKind.filterValues { it in granted }.keys.toList()

  /** Samsung Health's errors as coded errors, so JavaScript can tell them apart. */
  private suspend fun <T> guarded(activity: Activity? = null, block: suspend () -> T): T {
    try {
      return block()
    } catch (error: ResolvablePlatformException) {
      // Not installed, outdated or never opened: Samsung Health can walk the user through it.
      if (activity != null && error.hasResolution) {
        activity.runOnUiThread { error.resolve(activity) }
      }
      throw CodedException("ERR_SAMSUNG_HEALTH_PLATFORM", describe(error), error)
    } catch (error: AuthorizationException) {
      throw CodedException("ERR_SAMSUNG_HEALTH_AUTHORIZATION", describe(error), error)
    } catch (error: HealthDataException) {
      throw CodedException("ERR_SAMSUNG_HEALTH", describe(error), error)
    }
  }

  private fun describe(error: HealthDataException) = "${error.errorCode ?: "?"}: ${error.errorMessage}"

  companion object {
    const val LINKED = true

    /** A guard against a page token that never runs out. */
    private const val MAX_PAGES = 20
  }
}
