# Wi-Fi ELM327: the plan

Approved as written. Build order and the decisions that are not code.

## Transport
A native plugin (`WifiElm327Plugin.java`), modelled on `BluetoothSppPlugin.java`: open a TCP socket,
read, write, close, and hand bytes to the same JS transport layer the BLE and SPP paths use. It is the
third transport behind the existing interface, and nothing above it knows which one it is on.

Why not from the WebView, corrected after research: the first reason given here was mixed content, and
that was wrong. Chrome 142 (stable 28 Oct 2025, Android 30 Oct 2025) and Safari both ship Local Network
Access: a site reaching a private address gets one permission prompt, and if it is granted, mixed
content is relaxed for private IP literals (MDN, 2026-08-12; WebKit bug 295047, enabled by default
2025-06-26). So an https page can reach `http://192.168.0.10` with one tap.

The real reason is that the adapters speak raw TCP on port 35000 and nothing else. The manual for the
common WiFi clone states the default address and port (manuals.plus, WIFI V1.5 PIC18F25K80); the
Hackaday teardown describes the firmware as looping the CAN bus "to an TCP port"; and a developer who
tried it reports "My ELM327 Wi-Fi device does not support websockets" (stackoverflow.com/q/26671189).
No browser API opens a raw TCP socket, so the socket has to be opened by something native.

That is also why the browser and the iPhone do not get Wi-Fi from this work: Bluefy is Web Bluetooth
only (bluefy.app/guide.html), and the iPhone path today is BLE through Bluefy, which already works.
The bridge pattern that does work from a page is WebSocketGaugeServer or ZoeWeb's bundled WebSocket
bridge, and both are a process on a machine, not a page.

What that costs, said plainly: Wi-Fi works in the installed Android app and not in the browser, so the
Wi-Fi option is hidden on the web build rather than offered and failing. It does nothing for the
iPhone: there is no iOS platform in the project (only `@capacitor/android` is installed), so "supported
on iPhone" would mean adding the platform, a Swift plugin, and a signing path. That is its own piece of
work.

## The licence window
The check runs at app start, never when the app is about to talk to the car, because that is exactly
the moment the phone is on the adapter's hotspot with no internet.

**A licence stays valid for 14 days after the last successful check.** A workshop that connects the
adapter first thing and never opens the app on a normal network is not locked out of its own tool, and
a revoked licence still expires within a fortnight. No internet is "cannot check now", never
"invalid". The Drive backup queues and runs when a network exists; it does not retry in a loop while
the phone is on the hotspot.

## The socket across a screen lock
Android may keep a backgrounded app's socket alive or may not, depending on the device and the battery
policy. The app must not show a connection it cannot prove: on resume it probes the adapter with a
short command, and shows either "connected" (the probe answered), "reconnecting" (one attempt in
flight), or "the adapter dropped, reconnect" with the address it had. A screen that looks connected and
is not is the failure this rule exists to prevent.

## The address
Default 192.168.0.10:35000, remembered per adapter, editable, with the IP and port fields the todo
already asks for. A wrong address fails in about five seconds: one connect attempt with a short
timeout, one retry, then a message naming what was tried.

"Find my adapter" is a button, never a first-launch scan, and it names the address that answered so the
person can keep it. A phone probing a subnet the first time someone opens the app is how an app gets
reported.

## The five steps
Same five as Bluetooth, same words: choose the adapter, connect, confirm the car answers, read, done.
The one that genuinely differs is the hotspot: joining the adapter's network is a phone setting, not an
in-app picker, so that step says so and offers the phone's Wi-Fi settings instead of pretending to
control it. Everything after the connection is the same ELM327 conversation.

## The offline chip
`SAD.updateNet` (`js/app-core.js`) shows «بدون إنترنت» whenever `navigator.onLine` is false, which is
the whole time the phone is on the adapter's network. It has to tell "offline because of the car" from
"offline for no reason", or it becomes the first thing a customer reports as a bug.

## The constraint that governs everything
The Bluetooth path wins. If the Wi-Fi transport cannot be added without touching how BLE and SPP
connect, the Wi-Fi work waits. Proof at the end: the Bluetooth flows re-run unchanged, the transport
tests extended to the third one, and the offline chip proven in both states.
