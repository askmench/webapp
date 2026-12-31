// The camera of the app: what is taken here is of now, and says so on the photo. What Mench is, in full: https://mench.com/about
package com.mench.phone

import android.Manifest
import android.content.Intent as AndroidIntent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Typeface
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.lifecycle.awaitInstance
import androidx.camera.view.PreviewView
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import java.io.File
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.UUID
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** `most`: how many can be taken; `had`: those that were taken already; `done`: is given all of them */
@Composable fun Camera(most: Int, had: List<String>, done: (List<String>) -> Unit) {
    val context = LocalContext.current; val owner = LocalLifecycleOwner.current; var may by remember { mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) }; var asked by remember { mutableStateOf(false) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { may = it; asked = true }; LaunchedEffect(Unit) { if (!may) ask.launch(Manifest.permission.CAMERA) }
    if (!may) { Column(Modifier.fillMaxSize().safeDrawingPadding().padding(32.dp), Arrangement.Center, Alignment.CenterHorizontally) { if (asked) {
        Text(said("nocamera"), color = Color.White, fontSize = 17.sp, textAlign = TextAlign.Center); Spacer(Modifier.height(20.dp)); Button({ context.startActivity(AndroidIntent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))) }) { Text(said("settings")) }
        TextButton({ Way.back() }) { Text(said("cancel"), color = Color.White) } } }; return }
    val shot = remember { ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).build() }; val view = remember { PreviewView(context).apply { implementationMode = PreviewView.ImplementationMode.COMPATIBLE } }
    var photos by remember { mutableStateOf(had) }; var busy by remember { mutableStateOf(false) }; var ready by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { val all = ProcessCameraProvider.awaitInstance(context); withContext(Dispatchers.Main) { all.unbindAll(); val preview = Preview.Builder().build().apply { surfaceProvider = view.surfaceProvider }
        try { all.bindToLifecycle(owner, if (all.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)) CameraSelector.DEFAULT_BACK_CAMERA else CameraSelector.DEFAULT_FRONT_CAMERA, preview, shot); ready = true } catch (e: Exception) { android.util.Log.w("mench", "no camera: ${e.message}") } } }
    fun take() { if (busy || !ready || photos.size >= most) return; busy = true
        shot.takePicture(ContextCompat.getMainExecutor(context), object : ImageCapture.OnImageCapturedCallback() {
            override fun onCaptureSuccess(image: ImageProxy) { photos = photos + Shot.keep(image); busy = false }
            override fun onError(e: ImageCaptureException) { android.util.Log.w("mench", "not taken: ${e.message}"); busy = false }
        }) }
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        AndroidView({ view }, Modifier.fillMaxSize())
        IconButton({ Way.back() }, Modifier.statusBarsPadding().padding(8.dp).testTag("close").semantics { contentDescription = Phone.say("cancel") }) { Icon("far fa-xmark", 24.sp, Color.White) }
        Column(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Color(0x88000000)).navigationBarsPadding().padding(16.dp)) {
            if (photos.isNotEmpty()) Row(Modifier.fillMaxWidth().padding(bottom = 14.dp).horizontalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) { photos.forEach { f -> Picture(f, Modifier.size(60.dp).clip(RoundedCornerShape(8.dp)).pressed { photos = photos - f }, 200) } }
            Box(Modifier.fillMaxWidth()) {
                Box(Modifier.align(Alignment.Center).size(76.dp).clip(CircleShape).border(4.dp, Color.White, CircleShape).padding(9.dp).clip(CircleShape).background(if (busy || !ready) Color.Gray else Color.White).pressed(::take).testTag("shot").semantics { contentDescription = Phone.say("photo"); if (!ready) disabled() })
                // (a photo that is still being made is one of them)
                if (photos.isNotEmpty()) TextButton({ Way.back(); done(photos) }, Modifier.align(Alignment.CenterEnd).testTag("use"), enabled = !busy) { Text(said("use") + "  " + photos.size, color = Color.White, fontSize = 17.sp, fontWeight = FontWeight.Bold) }
            }
        }
    }
}

/** A photo as it is kept: no larger than Mench says a photo of the app is, with the time it was taken on it, and with nothing of where */
object Shot {
    fun keep(image: ImageProxy): String {
        val bytes = image.planes[0].buffer.let { b -> ByteArray(b.remaining()).also(b::get) }; val turned = image.imageInfo.rotationDegrees; image.close(); val raw = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        return keep(if (turned == 0) raw else Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, Matrix().apply { postRotate(turned.toFloat()) }, true))
    }
    fun keep(photo: Bitmap, at: LocalDateTime = LocalDateTime.now()): String {
        val h = Phone.world?.held; val wide = h?.number("wide", 1600)?.toInt() ?: 1600; val by = minOf(1f, wide.toFloat() / maxOf(photo.width, photo.height))
        val small = Bitmap.createScaledBitmap(photo, (photo.width * by).toInt(), (photo.height * by).toInt(), true).let { if (it.isMutable) it else it.copy(Bitmap.Config.ARGB_8888, true) }
        val size = maxOf(small.width, small.height) / 34f; val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.WHITE; textSize = size; typeface = Typeface.DEFAULT_BOLD; setShadowLayer(size / 5, 0f, 0f, android.graphics.Color.BLACK) }
        Canvas(small).drawText(at.format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT)), size * 0.7f, small.height - size * 0.8f, paint)
        return File(Phone.photos, UUID.randomUUID().toString() + ".jpg").also { f -> f.outputStream().use { small.compress(Bitmap.CompressFormat.JPEG, h?.number("good", 75)?.toInt() ?: 75, it) } }.path
    }
}
