package app.mailwerk.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.mailwerk.data.Account
import app.mailwerk.tr

/** Logo eines Postfachs (für die Einblendung und die Liste); null = keins hinterlegt */
@Composable
fun rememberAccountLogo(a: Account?): ImageBitmap? = remember(a?.logoPath) {
    a?.logoPath?.let { runCatching { android.graphics.BitmapFactory.decodeFile(it)?.asImageBitmap() }.getOrNull() }
}

/** Kleines Logo-Abzeichen (statt Farbpunkt) für Mails eines hervorgehobenen Postfachs */
@Composable
fun AccountLogoBadge(a: Account, size: Dp) {
    val logo = rememberAccountLogo(a)
    Box(Modifier.size(size).clip(CircleShape).background(Color.White).border(1.5.dp, accountColor(a), CircleShape).padding(2.dp),
        contentAlignment = Alignment.Center) {
        if (logo != null) Image(logo, null, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
        else Text(a.name.ifBlank { a.email }.take(1).uppercase(), color = accountColor(a), fontWeight = FontWeight.Bold, fontSize = (size.value * 0.5f).sp)
    }
}

/** Firmenlogo als gut lesbares Schildchen in der Mailliste (breit statt winziger Kreis) */
@Composable
fun AccountLogoTag(a: Account) {
    val logo = rememberAccountLogo(a)
    val c = accountColor(a)
    Box(Modifier.height(24.dp).widthIn(min = 24.dp, max = 78.dp).clip(RoundedCornerShape(7.dp)).background(Color.White)
        .border(1.5.dp, c, RoundedCornerShape(7.dp)).padding(horizontal = 5.dp, vertical = 2.dp), contentAlignment = Alignment.Center) {
        if (logo != null) Image(logo, a.name, Modifier.height(20.dp), contentScale = ContentScale.Fit)
        else Text(a.name.ifBlank { a.email }, color = c, fontWeight = FontWeight.Bold, fontSize = 11.sp, maxLines = 1)
    }
}

fun accountColor(a: Account): Color = if (a.color != 0) Color(a.color) else Color(0xFF3D4FE0)

/**
 * Große, blinkende Einblendung bei neuer Mail für ein hervorgehobenes Postfach:
 * Logo groß in der Mitte, pulsiert und blinkt; antippen öffnet die Mail, sonst nach ein paar Sekunden weg.
 */
@Composable
fun HighlightOverlay(vm: MainViewModel) {
    val h by vm.highlight.collectAsState()
    AnimatedVisibility(h != null, enter = fadeIn() + scaleIn(initialScale = 0.85f), exit = fadeOut()) {
        val ev = h ?: return@AnimatedVisibility
        LaunchedEffect(ev) { kotlinx.coroutines.delay(8000); if (vm.highlight.value === ev) vm.highlight.value = null }
        val color = accountColor(ev.account)
        val logo = rememberAccountLogo(ev.account)
        val pulse = rememberInfiniteTransition(label = "blink")
        val scale by pulse.animateFloat(0.9f, 1.08f, infiniteRepeatable(tween(520, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "s")
        val blink by pulse.animateFloat(1f, 0.25f, infiniteRepeatable(tween(520), RepeatMode.Reverse), label = "a")
        val glow by pulse.animateFloat(0.35f, 0.9f, infiniteRepeatable(tween(520), RepeatMode.Reverse), label = "g")
        val m = ev.messages.first()
        val close = { vm.highlight.value = null }
        Box(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color(0xFA0E1022), lerpDark(color))))
            .clickable(remember { MutableInteractionSource() }, null) { close() }, contentAlignment = Alignment.Center) {
            Column(Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(18.dp)) {
                Text(tr("NEUE MAIL"), color = color.copy(alpha = 0.6f + 0.4f * blink), style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold, letterSpacing = 4.sp)
                // Leuchtender Rahmen + Logo, pulsierend und blinkend
                Box(Modifier.scale(scale).graphicsLayer { alpha = 0.55f + 0.45f * blink }
                    .clip(RoundedCornerShape(32.dp)).background(color.copy(alpha = glow)).padding(10.dp)
                    .clip(RoundedCornerShape(24.dp)).background(Color.White).padding(22.dp)
                    .widthIn(min = 200.dp, max = 300.dp).heightIn(min = 140.dp, max = 220.dp),
                    contentAlignment = Alignment.Center) {
                    if (logo != null) Image(logo, ev.account.name, Modifier.widthIn(max = 256.dp).heightIn(max = 176.dp), contentScale = ContentScale.Fit)
                    else Text(ev.account.name.ifBlank { ev.account.email }, color = color, fontWeight = FontWeight.Bold, fontSize = 34.sp, textAlign = TextAlign.Center)
                }
                Text(if (ev.messages.size == 1) tr("für {0}", ev.account.name.ifBlank { ev.account.email })
                     else tr("{0} neue Mails für {1}", ev.messages.size, ev.account.name.ifBlank { ev.account.email }),
                    color = Color.White, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color.White.copy(alpha = 0.1f)).padding(14.dp)) {
                    Text(m.fromName.ifBlank { m.fromAddr }, color = Color.White, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(m.subject.ifBlank { tr("(kein Betreff)") }, color = Color.White.copy(alpha = 0.85f), maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    OutlinedButton(onClick = close, modifier = Modifier.height(50.dp),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White)) { Text(tr("Später")) }
                    Button(onClick = { close(); vm.push(Screen.Thread(m.threadKey)) }, modifier = Modifier.height(50.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = color, contentColor = Color.White)) { Text(tr("Jetzt öffnen")) }
                }
                Spacer(Modifier.height(4.dp))
            }
        }
    }
}

private fun lerpDark(c: Color) = androidx.compose.ui.graphics.lerp(Color(0xFA0E1022), c, 0.35f).copy(alpha = 0.98f)
