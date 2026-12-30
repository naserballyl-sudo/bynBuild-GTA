import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'package:webview_flutter/webview_flutter.dart';

const updateUrl = String.fromEnvironment('UPDATE_URL');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations(
      [DeviceOrientation.landscapeLeft, DeviceOrientation.landscapeRight]);
  await SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  runApp(MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(),
      home: const Directionality(textDirection: TextDirection.rtl, child: Game())));
}

class Game extends StatefulWidget {
  const Game({super.key});
  @override
  State<Game> createState() => _GameState();
}

class _GameState extends State<Game> {
  late final WebViewController web;
  late Directory dir;
  bool loading = true, busy = false;

  @override
  void initState() {
    super.initState();
    web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(Colors.black)
      ..addJavaScriptChannel('App', onMessageReceived: (m) {
        if (m.message == 'update') update();
        if (m.message == 'reset') reset();
        if (m.message == 'reload') start();
      });
    start();
  }

  Future<int> bundled() async =>
      jsonDecode(await rootBundle.loadString('game/version.json'))['version'];

  Future<int> installed() async {
    final f = File('${dir.path}/version.json');
    try {
      return jsonDecode(await f.readAsString())['version'];
    } catch (_) {
      return 0;
    }
  }

  Future<String> gameFile(String name) async {
    final f = File('${dir.path}/$name');
    if (await installed() > await bundled() && await f.exists()) {
      return f.readAsString();
    }
    return rootBundle.loadString('game/$name');
  }

  Future<String> city() async {
    final f = File('${dir.path}/kafd.json');
    if (await f.exists()) return f.readAsString();
    const a = '24.7625,46.6405';
    const q = '[out:json][timeout:25];(way[building](around:700,$a);'
        'way[highway](around:900,$a);way[leisure=park](around:900,$a);'
        'way[natural=water](around:900,$a););out geom;';
    try {
      final r = await http.post(
          Uri.parse('https://overpass-api.de/api/interpreter'),
          headers: {'User-Agent': 'RiyadhRealLife/2.0'},
          body: {'data': q}).timeout(const Duration(seconds: 35));
      if (r.statusCode != 200) return 'null';
      final s = utf8.decode(r.bodyBytes);
      if ((jsonDecode(s)['elements'] as List).isEmpty) return 'null';
      await f.writeAsString(s);
      return s;
    } catch (_) {
      return 'null';
    }
  }

  Future<void> start() async {
    setState(() => loading = true);
    try {
      dir = await getApplicationSupportDirectory();
      final three = await rootBundle.loadString('assets/three.min.js');
      final mat = await gameFile('materials.json');
      final js = await gameFile('game.js');
      final data = (await city()).replaceAll('<', r'\u003c');
      await web.loadHtmlString('''<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"></head>
<body style="margin:0;background:#000;color:#fff">
<script>window.onerror=function(m){document.body.innerHTML='<p style="padding:20px">خطأ في اللعبة: '+m+'</p><button onclick="App.postMessage(\\'reset\\')">استرجاع النسخة الأصلية</button> <button onclick="App.postMessage(\\'update\\')">تحديث</button>'}</script>
<script>$three</script><script>window.MAT=$mat;window.CITY=$data;</script><script>$js</script></body></html>''');
    } catch (e) {
      note('تعذر التشغيل: $e');
    }
    if (mounted) setState(() => loading = false);
  }

  void note(String t) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t)));
  }

  Future<String> fetch(String name) async {
    final r = await http
        .get(Uri.parse('$updateUrl$name?t=${DateTime.now().millisecondsSinceEpoch}'))
        .timeout(const Duration(seconds: 25));
    if (r.statusCode != 200) throw HttpException('${r.statusCode} $name');
    return utf8.decode(r.bodyBytes);
  }

  Future<void> update() async {
    if (busy) return;
    busy = true;
    note('جارٍ البحث عن تحديث…');
    try {
      final info = await fetch('version.json');
      final j = jsonDecode(info);
      final int v = j['version'];
      final a = await installed(), b = await bundled();
      if (v <= (a > b ? a : b)) {
        note('لعبتك محدثة');
      } else {
        final files = <String, String>{};
        for (final n in List<String>.from(j['files'])) {
          files[n] = await fetch(n);
        }
        for (final e in files.entries) {
          await File('${dir.path}/${e.key}').writeAsString(e.value);
        }
        await File('${dir.path}/version.json').writeAsString(info);
        await start();
        note('تم التحديث إلى الإصدار $v');
      }
    } catch (_) {
      note('تعذر التحديث: تأكد من الإنترنت وأن المستودع عام');
    }
    busy = false;
  }

  Future<void> reset() async {
    final f = File('${dir.path}/version.json');
    if (await f.exists()) await f.delete();
    await start();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
      backgroundColor: Colors.black,
      body: Stack(children: [
        WebViewWidget(controller: web),
        if (loading)
          const Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
            CircularProgressIndicator(),
            SizedBox(height: 12),
            Text('جارٍ تحميل الرياض…')
          ])),
      ]));
}
