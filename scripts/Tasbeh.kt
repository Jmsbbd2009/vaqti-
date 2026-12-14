package vaqti.app

import android.app.*
import android.content.*
import android.graphics.Color
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

private fun prefs(c: Context) = c.getSharedPreferences("tasbeh4", Context.MODE_PRIVATE)
private fun show(c: Context) {
  val p=prefs(c)
  val nm=c.getSystemService(NotificationManager::class.java)
  nm.cancel("vaqti-tasbeh-lock",0)
  if (!p.getBoolean("on",false)) { nm.cancel("vaqti-tasbeh-lock",341); return }
  if (android.os.Build.VERSION.SDK_INT >= 26) {
    nm.createNotificationChannel(NotificationChannel("tasbeh4","Qulf ekranidagi tasbeh",NotificationManager.IMPORTANCE_DEFAULT).apply {
      setSound(null,null); enableVibration(false); setShowBadge(false)
    })
  }
  val name=p.getString("name","") ?: ""
  val total=p.getInt("base",0)
  val goal=p.getInt("goal",33)
  val tap=PendingIntent.getBroadcast(c,341,Intent(c,TasbehReceiver::class.java),PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  val b=if(android.os.Build.VERSION.SDK_INT>=26) Notification.Builder(c,"tasbeh4") else Notification.Builder(c)
  nm.notify("vaqti-tasbeh-lock",341,b.setSmallIcon(android.R.drawable.ic_popup_reminder).setColor(Color.rgb(25,99,79))
    .setContentTitle("$name  •  $total / $goal").setContentText("Sanash uchun +1 ni bosing")
    .setVisibility(Notification.VISIBILITY_PUBLIC).setOnlyAlertOnce(true).setShowWhen(false)
    .setOngoing(true).setContentIntent(tap).setProgress(goal,minOf(total,goal),false)
    .addAction(Notification.Action.Builder(android.R.drawable.ic_input_add,"+1 Tasbeh",tap).build()).build())
}
class TasbehReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val p=prefs(context)
    if (!p.getBoolean("on",false)) return
    val name=p.getString("name","") ?: ""
    val order=(p.getString("order","") ?: "").split('|').filter { it.isNotEmpty() }
    val next=p.getInt("base",0)+1
    val edit=p.edit().putInt("pending",p.getInt("pending",0)+1)
    if(order.isNotEmpty() && next>=33) {
      edit.putString("name",order[(order.indexOf(name)+1)%order.size]).putInt("base",0)
    } else edit.putInt("base",next)
    edit.commit()
    show(context)
  }
}
class TasbehModule(val ctx: ReactApplicationContext): ReactContextBaseJavaModule(ctx) {
  override fun getName()="VaqtiCounter"
  private val pool=android.media.SoundPool.Builder().setMaxStreams(4)
    .setAudioAttributes(android.media.AudioAttributes.Builder()
      .setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
      .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build()
  private val bead=pool.load(ctx,R.raw.beadtap,1)
  @ReactMethod fun click(finish:Boolean) {
    if (ctx.getSystemService(android.media.AudioManager::class.java).ringerMode != android.media.AudioManager.RINGER_MODE_NORMAL) return
    val rate=if(finish) 0.83f else 0.98f+kotlin.random.Random.nextFloat()*0.06f
    pool.play(bead,0.8f,0.8f,1,0,rate)
  }
  override fun invalidate() {
    pool.release()
    super.invalidate()
  }
  @ReactMethod fun sync(on:Boolean,name:String,count:Int,goal:Int,order:String) {
    ctx.runOnUiQueueThread {
      if(on && prefs(ctx).getInt("pending",0)>0) return@runOnUiQueueThread
      prefs(ctx).edit().putString("order",order).putBoolean("on",on).putString("name",name).putInt("base",count).putInt("goal",goal).apply()
      show(ctx)
    }
  }
  @ReactMethod fun take(promise:Promise) {
    ctx.runOnUiQueueThread {
      val p=prefs(ctx)
      val result=p.getInt("pending",0)
      p.edit().remove("pending").commit()
      promise.resolve(result)
    }
  }
}
class TasbehPackage: ReactPackage {
  override fun createNativeModules(ctx:ReactApplicationContext):List<NativeModule> = listOf(TasbehModule(ctx))
  override fun createViewManagers(ctx:ReactApplicationContext):List<ViewManager<in Nothing,in Nothing>> = emptyList()
}
