// Coordinator export: ONE code block for BOTH sandbox workflows
//   1933886108 "[Sandbox] Case - Record owner coordinator export v2"  (enrols Deals, 0-3)
//   1932723082 "[Sandbox] BCBA - Record owner coordinator export v2"  (enrols BCBAs, 2-72890322)
// The object type is taken from the enrolled record (event.object.objectType), not from a constant,
// so pasting this into either workflow cannot point it at the wrong object.
// An object type that is neither a Case nor a BCBA stops at stage "object_type" and writes nothing.
const hubspot=require('@hubspot/api-client');
const crypto=require('crypto');
const CASE='0-3',BCBA='2-72890322',TEAM='2-72890324',PORTAL='52311591';
const text=v=>String(v??'').trim();
// HubSpot passes standard objects by name ("DEAL"); custom objects by type ID or by name.
const typeOf=raw=>{
 const t=text(raw).toUpperCase();
 if(t==='DEAL'||t==='DEALS'||t===CASE)return CASE;
 if(t===BCBA||/^P(\d+)?_BCBAS?$/.test(t)||t==='BCBA'||t==='BCBAS')return BCBA;
 return null;
};
exports.main=async(event)=>{
 let stage='event_validation',clear,recordConfirmed=false;
 const entries=[];let logBytes=0;
 const detail=e=>{
  let body=e?.body??e?.response?.body;
  if(typeof body==='string'){try{body=JSON.parse(body);}catch{body=null;}}
  const rawStatus=e?.statusCode??e?.response?.status??e?.code;
  const n=Number(rawStatus);
  const rawId=body?.correlationId??e?.headers?.['x-hubspot-correlation-id'];
  return {httpStatus:Number.isInteger(n)&&n>=100&&n<=599?n:undefined,correlationId:typeof rawId==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(rawId)?rawId:undefined};
 };
 const log=(level,code,extra={})=>{
  const line=JSON.stringify({level,stage,code,...extra});
  if(entries.length>=10||logBytes+Buffer.byteLength(line,'utf8')+1>1600)return;
  logBytes+=Buffer.byteLength(line,'utf8')+1;entries.push(line);
  if(level==='error')console.error(line);else console.log(line);
 };
 const done=status=>{
  log('info',status);
  return {outputFields:{output_log:entries.join('\n')}};
 };
 try{
  if(String(event.origin?.portalId??'')!==PORTAL)throw Error('Unexpected event account');
  const id=text(event.object?.objectId);
  if(!/^\d+$/.test(id))throw Error('Missing enrolled record identifier');
  stage='object_type';
  const rawType=text(event.object?.objectType??event.object?.objectTypeId).slice(0,40).replace(/[^a-zA-Z0-9_-]/g,'');
  const TYPE=typeOf(rawType);
  log('info','object_type',{received:rawType,resolved:TYPE??'unsupported'});
  if(!TYPE)throw Error('Unsupported enrolled object type');
  stage='authentication';
  const credential=process.env.case_owner;
  if(!credential)throw Error('Missing configured secret');
  const c=new hubspot.Client({accessToken:credential});
  stage='sandbox_verification';
  const response=await c.apiRequest({method:'GET',path:'/account-info/v3/details'});
  const account=await response.json();
  if(String(account.portalId)!==PORTAL||account.accountType!=='SANDBOX')throw Error('Credential does not target intended sandbox');
  const readOwner=async()=>text((await c.crm.objects.basicApi.getById(TYPE,id,['hubspot_owner_id'])).properties.hubspot_owner_id);
  const put=properties=>c.crm.objects.basicApi.update(TYPE,id,{properties});
  clear=status=>put({care_coordinator_first_name:'',care_coordinator_last_name:'',care_coordinator_email:'',coordinator_export_status:status,coordinator_export_source_snapshot:''});
  // Confirm the enrolled record exists before writing, including any error-cleanup write.
  stage='read_record';const owner=await readOwner();recordConfirmed=true;
  stage='invalidate_exports';await clear('refreshing');
  if(!owner){stage='clear_no_owner';await clear('no_owner');return done('no_owner');}
  const resolve=async()=>{
   const r=await c.crm.objects.searchApi.doSearch(TEAM,{filterGroups:[{filters:[{propertyName:'hubspot_user',operator:'EQ',value:owner}]}],properties:['first_name','last_name','email','active'],limit:2});
   if(!r.results?.length)return {status:'missing_match'};
   if(r.total!==1||r.results.length!==1||r.paging?.next)return {status:'duplicate_match'};
   const row=r.results[0],p=row.properties;
   let u;
   try{u=await c.crm.owners.ownersApi.getById(Number(owner));}
   catch(e){if(detail(e).httpStatus===404)return {status:'inactive'};throw e;}
   if(u.archived||!u.userId||p.active!=='true')return {status:'inactive'};
   const f=text(p.first_name),l=text(p.last_name),email=text(p.email);
   if(!f||!l||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return {status:'incomplete'};
   const snapshot=JSON.stringify({v:2,owner,directory:String(row.id),hash:crypto.createHash('sha256').update(JSON.stringify([owner,String(row.id),f,l,email,p.active])).digest('hex')});
   return {status:'ready',f,l,email,snapshot};
  };
  stage='directory_resolution';const first=await resolve();
  if(first.status!=='ready'){stage='clear_invalid_match';await clear(first.status);return done(first.status);}
  stage='source_recheck';const second=await resolve();
  if(await readOwner()!==owner||second.status!=='ready'||second.snapshot!==first.snapshot){
   const status=second.status==='ready'?'refreshing':second.status;
   await clear(status);return done(status);
  }
  stage='publish_exports';
  await put({care_coordinator_first_name:first.f,care_coordinator_last_name:first.l,care_coordinator_email:first.email,coordinator_export_source_snapshot:first.snapshot,coordinator_export_status:'ready'});
  stage='final_owner_recheck';
  if(await readOwner()!==owner){await clear('refreshing');return done('refreshing');}
  return done('ready');
 }catch(original){
  const failedStage=stage,safeDetail=detail(original);
  log('error','action_failed',safeDetail);
  if(recordConfirmed&&clear){
   try{await clear('error');log('info','exports_marked_error');}
   catch(cleanup){log('error','error_cleanup_failed',detail(cleanup));}
  }
  // Do not rethrow the SDK object: it can include response headers and cookies.
  // Preserve failure (not success) with a short error. Retry behavior must be tested.
  const message='Coordinator export failed at '+failedStage+
   (safeDetail.httpStatus?' HTTP '+safeDetail.httpStatus:'')+
   (safeDetail.correlationId?' correlation '+safeDetail.correlationId:'');
  const safe=new Error(message);safe.name='CoordinatorExportError';
  if(safeDetail.httpStatus){safe.statusCode=safeDetail.httpStatus;safe.code=safeDetail.httpStatus;}
  safe.stack=safe.name+': '+message;
  throw safe;
 }
};
