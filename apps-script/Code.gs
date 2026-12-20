const FOLDER_NAME='Petra Tattoo Forms';

function doGet(){return ContentService.createTextOutput('ok');}

function out_(o){
 return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// the code lives in Project Settings, Script Properties, name DEVICE_CODE
function authOk_(d){
 var c=PropertiesService.getScriptProperties().getProperty('DEVICE_CODE');
 return !!c&&d.secret===c;
}

function ageFrom_(dob){
 var p=String(dob).split('-').map(Number);
 var t=Utilities.formatDate(new Date(),'America/Detroit','yyyy-MM-dd').split('-').map(Number);
 var a=t[0]-p[0];
 if(t[1]<p[1]||(t[1]===p[1]&&t[2]<p[2]))a--;
 return a;
}

function doPost(e){
 var d;
 try{d=JSON.parse(e.postData.contents);}catch(x){return out_({ok:false,error:'bad request'});}
 if(!authOk_(d)){
  Utilities.sleep(1500);
  return out_({ok:false,error:'unauthorized'});
 }
 if(d.action==='check')return out_({ok:true});
 var lock=LockService.getScriptLock();
 try{
  lock.waitLock(30000);
  if(!d.name||!d.dob||!d.id_photo||!d.signature)return out_({ok:false,error:'missing data'});
  var age=ageFrom_(d.dob);
  if(isNaN(age))return out_({ok:false,error:'bad date of birth'});
  d.age=age;
  var minor=age<18;
  if(minor&&(!d.guardian_name||!d.guardian_signature||!d.guardian_id||!d.birth_cert))return out_({ok:false,error:'missing guardian documents'});
  var b={id:blob_(d.id_photo,'id'),sig:blob_(d.signature,'signature')};
  if(minor){
   b.gsig=blob_(d.guardian_signature,'guardian-signature');
   b.gid=blob_(d.guardian_id,'guardian-id');
   b.birth=blob_(d.birth_cert,'birth-certificate');
  }
  var stamp=Utilities.formatDate(new Date(),'America/Detroit','yyyy-MM-dd HH-mm');
  var safeName=String(d.name).replace(/[/]/g,'-').slice(0,60);
  var folder=getRoot_().createFolder(stamp+' - '+safeName);
  Object.keys(b).forEach(function(k){folder.createFile(b[k]);});
  var pdf=makePdf_(d,b,stamp,safeName);
  folder.createFile(pdf);
  log_(d,folder);
  return out_({ok:true,folderUrl:folder.getUrl(),pdfName:pdf.getName(),pdf:Utilities.base64Encode(pdf.getBytes())});
 }catch(err){
  return out_({ok:false,error:String(err.message||err)});
 }finally{
  try{lock.releaseLock();}catch(x){}
 }
}

function getRoot_(){
 var it=DriveApp.getFoldersByName(FOLDER_NAME);
 return it.hasNext()?it.next():DriveApp.createFolder(FOLDER_NAME);
}

function blob_(url,base){
 var parts=String(url||'').split(',');
 var mime=(parts[0].match(/data:(.*?);/)||[])[1];
 if(mime!=='image/png'&&mime!=='image/jpeg')throw new Error('bad image');
 var ext=mime==='image/png'?'.png':'.jpg';
 return Utilities.newBlob(Utilities.base64Decode(parts[1]),mime,base+ext);
}

function fit_(img,w){
 var r=img.getHeight()/img.getWidth();
 img.setWidth(w);
 img.setHeight(Math.round(w*r));
}

function makePdf_(d,b,stamp,safeName){
 var doc=DocumentApp.create('tmp '+stamp);
 var body=doc.getBody();
 body.appendParagraph('Petra Tattoo - Consent Form').setHeading(DocumentApp.ParagraphHeading.HEADING1);
 body.appendParagraph('46550 Gratiot Ave, Chesterfield, MI 48051');
 body.appendParagraph('Submitted: '+stamp);
 var fields=[['Appointment date','appointment_date'],['Artist','artist'],['Price','price'],['Description of service','service'],['Deposit','deposit'],['Balance','balance'],['Name','name'],['Address','address'],['Date of birth','dob'],['Age','age'],['Phone','phone'],['Email','email'],['May we contact you?','may_contact'],['Parent or guardian name','guardian_name']];
 var rows=fields.filter(function(f){return d[f[1]];}).map(function(f){return [f[0],String(d[f[1]])];});
 body.appendTable(rows);
 body.appendParagraph('Questions').setHeading(DocumentApp.ParagraphHeading.HEADING2);
 (d.questions||[]).forEach(function(q){body.appendParagraph(String(q));});
 if(d.medical_details)body.appendParagraph('Details: '+d.medical_details);
 body.appendParagraph('Text the customer agreed to').setHeading(DocumentApp.ParagraphHeading.HEADING2);
 body.appendParagraph(String(d.legal_text||'').slice(0,20000)).setFontSize(8);
 body.appendParagraph('Customer signature, date '+(d.sign_date||'')).setHeading(DocumentApp.ParagraphHeading.HEADING3);
 fit_(body.appendImage(b.sig),300);
 body.appendParagraph('Customer ID photo').setHeading(DocumentApp.ParagraphHeading.HEADING3);
 fit_(body.appendImage(b.id),400);
 if(b.gsig){
  body.appendParagraph('Parent or guardian statement').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph(String(d.guardian_text||'')).setFontSize(8);
  body.appendParagraph('Guardian signature, date '+(d.guardian_date||'')).setHeading(DocumentApp.ParagraphHeading.HEADING3);
  fit_(body.appendImage(b.gsig),300);
  body.appendParagraph('Parent or guardian ID photo').setHeading(DocumentApp.ParagraphHeading.HEADING3);
  fit_(body.appendImage(b.gid),400);
  body.appendParagraph('Birth certificate of the minor').setHeading(DocumentApp.ParagraphHeading.HEADING3);
  fit_(body.appendImage(b.birth),400);
 }
 doc.saveAndClose();
 var file=DriveApp.getFileById(doc.getId());
 var pdf=file.getAs('application/pdf').setName(safeName+' '+stamp+'.pdf');
 file.setTrashed(true);
 return pdf;
}

function log_(d,folder){
 var props=PropertiesService.getScriptProperties();
 var id=props.getProperty('SHEET_ID');
 var ss;
 if(id){
  ss=SpreadsheetApp.openById(id);
 }else{
  ss=SpreadsheetApp.create('Petra Tattoo Log');
  props.setProperty('SHEET_ID',ss.getId());
  DriveApp.getFileById(ss.getId()).moveTo(getRoot_());
  ss.getSheets()[0].appendRow(['Submitted','Name','Phone','Email','Date of birth','Age','Appointment date','Artist','Service','Price','Deposit','Balance','May contact','Yes answers','Details','Folder']);
 }
 ss.getSheets()[0].appendRow([new Date(),d.name,d.phone,d.email,d.dob,d.age,d.appointment_date,d.artist,d.service,d.price,d.deposit,d.balance,d.may_contact,(d.flagged||[]).join('; '),d.medical_details||'',folder.getUrl()]);
}

// run once from the editor so Google asks for permissions
function authorize(){
 var dd=DocumentApp.create('auth test');
 DriveApp.getFileById(dd.getId()).setTrashed(true);
 var ss=SpreadsheetApp.create('auth test');
 DriveApp.getFileById(ss.getId()).setTrashed(true);
 Logger.log('Authorized');
}
