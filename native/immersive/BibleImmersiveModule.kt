package __APP_PACKAGE__

import android.view.View
import android.view.ViewTreeObserver
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

class BibleImmersiveModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context), LifecycleEventListener, ViewTreeObserver.OnWindowFocusChangeListener {
  private var enabled = false
  private var observedView: View? = null

  init { context.addLifecycleEventListener(this) }
  override fun getName() = "BibleImmersive"

  @ReactMethod
  fun setEnabled(value: Boolean, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      val activity = reactApplicationContext.currentActivity
      if (activity == null) { promise.reject("E_NO_ACTIVITY", "Reader activity is unavailable."); return@runOnUiThread }
      try {
        enabled = value
        if (value) bindFocus() else detach()
        applySystemBars()
        promise.resolve(null)
      } catch (error: Exception) {
        enabled = false
        detach()
        promise.reject("E_IMMERSIVE", "Could not change reader system bars.", error)
      }
    }
  }

  private fun bindFocus() {
    val decor = reactApplicationContext.currentActivity?.window?.decorView ?: return
    if (observedView !== decor) {
      detach()
      observedView = decor
      decor.viewTreeObserver.addOnWindowFocusChangeListener(this)
    }
  }
  private fun applySystemBars() {
    val activity = reactApplicationContext.currentActivity ?: return
    if (activity.isFinishing || activity.isDestroyed) return
    val controller = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
    if (enabled) {
      controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      controller.hide(WindowInsetsCompat.Type.systemBars())
    } else {
      controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_DEFAULT
      controller.show(WindowInsetsCompat.Type.systemBars())
    }
  }
  private fun detach() {
    observedView?.viewTreeObserver?.let { if (it.isAlive) it.removeOnWindowFocusChangeListener(this) }
    observedView = null
  }
  override fun onWindowFocusChanged(hasFocus: Boolean) { if (hasFocus && enabled) runCatching { applySystemBars() } }
  override fun onHostResume() { if (enabled) UiThreadUtil.runOnUiThread { runCatching { bindFocus(); applySystemBars() } } }
  override fun onHostPause() = Unit
  override fun onHostDestroy() { detach() }
  override fun invalidate() {
    reactApplicationContext.removeLifecycleEventListener(this)
    UiThreadUtil.runOnUiThread { enabled = false; detach(); runCatching { applySystemBars() } }
    super.invalidate()
  }
}
