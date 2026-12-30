import 'dart:convert';
import 'dart:io';
import 'package:archive/archive.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
class UpdateService{
 static const manifestUrl='https://raw.githubusercontent.com/CHANGE_ME/CHANGE_ME/main/content/version.json';
 static const packUrl='https://github.com/CHANGE_ME/CHANGE_ME/releases/latest/download/content-pack.zip';
 static Future<String> checkAndInstall()async{if(manifestUrl.contains('CHANGE_ME'))return 'نظام التحديث مهيأ؛ أضف روابط مستودعك في update_service.dart.';try{final r=await http.get(Uri.parse(manifestUrl)).timeout(const Duration(seconds:20));if(r.statusCode!=200)return 'تعذر الوصول إلى خادم التحديث.';final m=jsonDecode(r.body) as Map<String,dynamic>;final v='${m['version']??'0'}';final p=await SharedPreferences.getInstance();final old=p.getString('content_version')??'0';if(_cmp(v,old)<=0)return 'محتوى اللعبة محدّث بالفعل.';final pack=await http.get(Uri.parse(packUrl)).timeout(const Duration(minutes:2));if(pack.statusCode!=200)return 'تعذر تنزيل حزمة التحديث.';final docs=await getApplicationDocumentsDirectory();final stage=Directory('${docs.path}/content_staging');final live=Directory('${docs.path}/game_content');final backup=Directory('${docs.path}/content_backup');if(await stage.exists())await stage.delete(recursive:true);await stage.create(recursive:true);for(final f in ZipDecoder().decodeBytes(pack.bodyBytes).files){if(!f.isFile)continue;final n=f.name.replaceAll('\\','/');if(n.startsWith('/')||n.split('/').contains('..'))continue;final out=File('${stage.path}/$n');await out.parent.create(recursive:true);await out.writeAsBytes(f.content as List<int>,flush:true);}if(await backup.exists())await backup.delete(recursive:true);if(await live.exists())await live.rename(backup.path);await stage.rename(live.path);if(await backup.exists())await backup.delete(recursive:true);await p.setString('content_version',v);return 'تم تحديث محتوى اللعبة إلى $v.';}catch(_){return 'فشل التحديث؛ احتفظنا ببيانات اللعبة الحالية.';}}
 static int _cmp(String a,String b){final x=a.split('.').map((e)=>int.tryParse(e)??0).toList(),y=b.split('.').map((e)=>int.tryParse(e)??0).toList();for(var i=0;i<(x.length>y.length?x.length:y.length);i++){final p=i<x.length?x[i]:0,q=i<y.length?y[i]:0;if(p!=q)return p.compareTo(q);}return 0;}
}
