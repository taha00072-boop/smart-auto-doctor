# Wi-Fi ELM327: the plan

Approved as written. Build order and the decisions that are not code.

## Transport
A native plugin (`WifiElm327Plugin.java`), modelled on `BluetoothSppPlugin.java`: open a TCP socket,
read, write, close, and hand bytes to the same JS transport layer the BLE and SPP paths use. It is the
third transport behind the existing interface, and nothing above it knows which one it is on.

Why not from the WebView: the app's origin is `https` (`capacitor.config.json`,
`androidScheme: "https"`, `allowMixedContent: false`) and the adapter serves plain `http`. The
mixed-content rule blocks it, and turning that off for the whole app would be a security change far
bigger than this feature.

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
