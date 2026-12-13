(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,30893,a=>{"use strict";let b;var c,d,e,f,g,h,i=a.i(15284),j=a.i(73122),k=a.i(28321),l=a.i(19629),m=a.i(38287),n=a.i(68886),o=a.i(85054),p=a.i(53366),q=a.i(94936),r=a.i(99141),s=a.i(96235),t=a.i(57343),u=a.i(2774),v=a.i(59272),w=a.i(95764),x=a.i(39114),y=a.i(43327),z=a.i(36800),A=a.i(26202),B=a.i(63496),C=a.i(79981),D=a.i(42427),E=function(a,b,c){if(null!=b){var d,e;if("object"!=typeof b&&"function"!=typeof b)throw TypeError("Object expected.");if(c){if(!Symbol.asyncDispose)throw TypeError("Symbol.asyncDispose is not defined.");d=b[Symbol.asyncDispose]}if(void 0===d){if(!Symbol.dispose)throw TypeError("Symbol.dispose is not defined.");d=b[Symbol.dispose],c&&(e=d)}if("function"!=typeof d)throw TypeError("Object not disposable.");e&&(d=function(){try{e.call(this)}catch(a){return Promise.reject(a)}}),a.stack.push({value:b,dispose:d,async:c})}else c&&a.stack.push({async:!0});return b},F=(c="function"==typeof SuppressedError?SuppressedError:function(a,b,c){var d=Error(c);return d.name="SuppressedError",d.error=a,d.suppressed=b,d},function(a){function b(b){a.error=a.hasError?new c(b,a.error,"An error was suppressed during disposal."):b,a.hasError=!0}var d,e=0;return function c(){for(;d=a.stack.pop();)try{if(!d.async&&1===e)return e=0,a.stack.push(d),Promise.resolve().then(c);if(d.dispose){var f=d.dispose.call(d.value);if(d.async)return e|=2,Promise.resolve(f).then(c,function(a){return b(a),c()})}else e|=1}catch(a){b(a)}if(1===e)return a.hasError?Promise.reject(a.error):Promise.resolve();if(a.hasError)throw a.error}()});let G=w.n7.orThrow(2),H=a=>b=>{let c=(0,D.X)(b);a.sqlite.prepared`
      update evolu_config
      set "clock" = ${c}
      where "clock" < ${c};
    `},I=({sqlite:a})=>{for(let b of[t.B`
      alter table evolu_message_quarantine
      add column "reason" integer not null default ${t.B.raw(globalThis.String(A.M.Schema))};
    `,t.B`
      alter table evolu_message_quarantine
      add column "origin" integer not null default ${t.B.raw(globalThis.String(A.V.ReceivedMessage))};
    `,t.B`
      alter table evolu_message_quarantine
      add column "quarantinedAt" integer;
    `,t.B`
      create index evolu_message_quarantine_reason_timestamp
      on evolu_message_quarantine ("reason", "timestamp");
    `])a.exec(b)},J=(a,b)=>async c=>{let{deps:d}=c;if(!(await c((0,u.X)((0,u.h)(({resolve:c})=>{let e=new AbortController,f=Promise.withResolvers(),g=d.lockManager.request(`evolu-sharedwebworker-${a}`,{signal:e.signal},async()=>{c((0,s.N)()),await f.promise}).catch(o.z);b.defer(async()=>{e.abort(),f.resolve(),await g})}),t.Y))).ok)return(0,s.Y)({type:"DatabaseHeldError",name:a});let e=await c(d.evolu7DatabaseExists(a));if(!e.ok)return e;if(!e.value)return(0,s.N)(null);if(d.waitForDatabaseRelease){let b=await c(d.waitForDatabaseRelease(a));if(!b.ok)return b}let f=b.use(await c.ok((0,t.X)(a)));return(0,s.U)(()=>K(f),n.a)},K=a=>{let{rows:b}=a.exec(t.B`
    select 1
    from pragma_table_info('evolu_config')
    where "name" = 'appOwnerId';
  `);if(0===b.length)return null;let{rows:c}=a.exec(t.B`
    select "clock", "appOwnerId" from evolu_config limit 1;
  `);(0,l.k)(c);let{clock:d,appOwnerId:e}=(0,s.W)(L.fromUnknown((0,k.V)(c)));return{sqlite:a,appOwnerId:e,clock:(0,D.L)(d)}},L=(0,w.MD)({clock:D._,appOwnerId:y.h}),M=(0,w.MD)({ownerId:y.z,timestamp:D._,table:w.uR,id:w.Zp,column:w.uR,value:w.y5}),N=(0,w.MD)({ownerId:y.h,id:w.Id}),O=a=>{let b=(0,k.V)(a),c=(0,q.G)(),d=!1,e=null;for(let b of a)switch(b.column){case"createdAt":d=!0;break;case"updatedAt":d=!1;break;case"isDeleted":e=t.I.is(b.value)?(0,t.E)(b.value):b.value;break;default:c[b.column]=b.value}return{table:b.table,id:(0,w.dR)(b.id),values:c,isInsert:d,isDelete:e}},P=a=>(b,c,d)=>{if((0,A.Y)(b))return!1;let e=(0,q.k)(a.sqliteSchema.tables,b);return null!=e&&(Q.has(c)||e.has(c))},Q=A.J.difference(new Set(["ownerId"])),R=a=>(b,c,d,e,f,g,h,i)=>{let j="createdAt"===g||"updatedAt"===g;if(j||a.sqlite.prepared`
        with
          existingTimestamp as (
            select 1
            from evolu_history
            where
              "ownerId" = ${b}
              and "table" = ${d}
              and "id" = ${e}
              and "column" = ${g}
              and "timestamp" >= ${i}
            limit 1
          )
        insert into ${t.B.identifier(d)}
          ("ownerId", "id", ${t.B.identifier(g)})
        select ${c}, ${f}, ${h}
        where not exists (select 1 from existingTimestamp)
        on conflict ("ownerId", "id") do update
          set ${t.B.identifier(g)} = ${h}
          where not exists (select 1 from existingTimestamp);
      `,a.sqlite.prepared`
      insert into evolu_history
        ("ownerId", "table", "id", "column", "value", "timestamp")
      values
        (
          ${b},
          ${d},
          ${e},
          ${g},
          ${h},
          ${i}
        )
      on conflict do nothing;
    `,j){let{rows:g}=a.sqlite.prepared`
        with
          firstChange as (
            select *
            from (
              select *
              from (
                select "timestamp"
                from evolu_history
                where
                  "ownerId" = ${b}
                  and "table" = ${d}
                  and "id" = ${e}
                  and "column" = 'createdAt'
                order by "timestamp"
                limit 1
              )
              union all
              select *
              from (
                select "timestamp"
                from evolu_history
                where
                  "ownerId" = ${b}
                  and "table" = ${d}
                  and "id" = ${e}
                  and "column" = 'updatedAt'
                order by "timestamp"
                limit 1
              )
            )
            order by "timestamp"
            limit 1
          ),
          lastChange as (
            select *
            from (
              select *
              from (
                select "timestamp"
                from evolu_history
                where
                  "ownerId" = ${b}
                  and "table" = ${d}
                  and "id" = ${e}
                  and "column" = 'createdAt'
                order by "timestamp" desc
                limit 1
              )
              union all
              select *
              from (
                select "timestamp"
                from evolu_history
                where
                  "ownerId" = ${b}
                  and "table" = ${d}
                  and "id" = ${e}
                  and "column" = 'updatedAt'
                order by "timestamp" desc
                limit 1
              )
            )
            order by "timestamp" desc
            limit 1
          )
        select
          firstChange."timestamp" as firstTimestamp,
          lastChange."timestamp" as lastTimestamp
        from
          firstChange,
          lastChange;
      `,h=g[0];(0,l.K)(h);let{firstTimestamp:i,lastTimestamp:j}=h,k=(0,v.g)((0,D.L)(i).millis),n=(0,m.B)(i,j)?null:(0,v.g)((0,D.L)(j).millis);a.sqlite.prepared`
        insert into ${t.B.identifier(d)}
          ("ownerId", "id", "createdAt", "updatedAt")
        values (${c}, ${f}, ${k}, ${n})
        on conflict ("ownerId", "id") do update
          set
            "createdAt" = excluded."createdAt",
            "updatedAt" = excluded."updatedAt";
      `}},S=a=>(b,c)=>{let d=t.B.identifier(b.table),{ownerId:e,id:f}=b;if(b.onlyIf){let c=a.sqlite.prepared`
          select 1 from ${d} where "ownerId" = ${e} and "id" = ${f};
        `.rows.length>0;switch(b.onlyIf.type){case"RowAbsent":if(c)return;break;case"RowMatches":if(!c)return;for(let[c,g]of Object.entries(b.onlyIf.values)){let{rows:b}=a.sqlite.prepared`
              select 1
              from ${d}
              where
                "ownerId" = ${e}
                and "id" = ${f}
                and ${t.B.identifier(c)} is ${g};
            `;if(0===b.length)return}break;default:(0,o.K)(b.onlyIf)}}if(b.isDelete)return void a.sqlite.prepared`
        delete from ${d}
        where "ownerId" = ${e} and "id" = ${f};
      `;let g=(0,v.g)(c);for(let[c,h]of(b.isInsert?a.sqlite.prepared`
        insert into ${d} ("ownerId", "id", "createdAt")
        values (${e}, ${f}, ${g})
        on conflict ("ownerId", "id") do update
          set
            "createdAt" = coalesce("createdAt", "updatedAt", ${g}),
            "updatedAt" = case
              when "createdAt" = ${g} then "updatedAt"
              else ${g}
            end;
      `:a.sqlite.prepared`
        update ${d}
        set
          "createdAt" = coalesce("createdAt", "updatedAt", ${g}),
          "updatedAt" = case
            when "createdAt" = ${g} then "updatedAt"
            else ${g}
          end
        where "ownerId" = ${e} and "id" = ${f};
      `,V(b)))a.sqlite.prepared`
        update ${d}
        set ${t.B.identifier(c)} = ${h}
        where "ownerId" = ${e} and "id" = ${f};
      `},T=a=>(b,c,d,e)=>{let f=(0,y._)(b),g=[],h=!1,i=(0,C.C)(a)(f,(0,D.X)((0,k.V)(c).timestamp)),{firstTimestamp:j,lastTimestamp:l}=i,m=i.storedBytes??0,n=m!==U;for(let{timestamp:b,change:d}of c){let c=(0,D.X)(b);if([j,l]=(0,C.U)(c,j,l),!a.baseSqliteStorage.insertTimestamp(f,c))continue;h=!0,n&&(m+=(0,z.j)({timestamp:b,change:d}));let i=(0,D.C)(a)(b.millis,e);g.push({change:d,timestamp:b,timestampBytes:c,idBytes:(0,w.TE)(d.id),hasDrift:i})}for(let{change:c,timestamp:h,timestampBytes:i,idBytes:j,hasDrift:l}of(g.sort((a,b)=>(0,r.M)(a.change.table,b.change.table)||(0,r.V)(a.idBytes,b.idBytes)),g))for(let[g,m]of(0,k.k)(V(c),[c.isInsert?"createdAt":"updatedAt",(0,v.g)(h.millis)]))!l&&P(a)(c.table,g,m)?R(a)(f,b,c.table,j,c.id,g,m,i):a.sqlite.prepared`
            insert into evolu_message_quarantine
              (
                "ownerId",
                "timestamp",
                "table",
                "id",
                "column",
                "value",
                "reason",
                "origin",
                "quarantinedAt"
              )
            values
              (
                ${f},
                ${i},
                ${c.table},
                ${j},
                ${g},
                ${m},
                ${l?A.M.TimestampDrift:A.M.Schema},
                ${d},
                ${e}
              )
            on conflict do nothing;
          `;return h&&(0,C.c)(a)(f,m,j,l),h},U=1,V=a=>{let b=(0,q.a)(a.values);return null==a.isDelete?b:(0,k.k)(b,["isDeleted",(0,t.M)(a.isDelete)])},W=a=>b=>{let c=new Map;for(let d of b)c.set(d,(0,s.U)(()=>a.sqlite.exec((0,t.z)(d)).rows,n.a));return c};var X=a.i(84714);let Y={sizeof:88,members:{iVersion:{offset:0,signature:"i"},szOsFile:{offset:4,signature:"i"},mxPathname:{offset:8,signature:"i"},pNext:{offset:12,signature:"p"},zName:{offset:16,signature:"s"},pAppData:{offset:20,signature:"p"},xOpen:{offset:24,signature:"i(pppip)"},xDelete:{offset:28,signature:"i(ppi)"},xAccess:{offset:32,signature:"i(ppip)"},xFullPathname:{offset:36,signature:"i(ppip)"},xDlOpen:{offset:40,signature:"v(pp)"},xDlError:{offset:44,signature:"v(pip)"},xDlSym:{offset:48,signature:"p()"},xDlClose:{offset:52,signature:"v(pp)"},xRandomness:{offset:56,signature:"i(pip)"},xSleep:{offset:60,signature:"i(pi)"},xCurrentTime:{offset:64,signature:"i(pp)"},xGetLastError:{offset:68,signature:"i(pip)"},xCurrentTimeInt64:{offset:72,signature:"i(pp)"},xSetSystemCall:{offset:76,signature:"i(ppp)"},xGetSystemCall:{offset:80,signature:"p(pp)"},xNextSystemCall:{offset:84,signature:"p(pp)"}}},Z={iVersion:{offset:0,signature:"i"},xClose:{offset:4,signature:"i(p)"},xRead:{offset:8,signature:"i(ppij)"},xWrite:{offset:12,signature:"i(ppij)"},xTruncate:{offset:16,signature:"i(pj)"},xSync:{offset:20,signature:"i(pi)"},xFileSize:{offset:24,signature:"i(pp)"},xLock:{offset:28,signature:"i(pi)"},xUnlock:{offset:32,signature:"i(pi)"},xCheckReservedLock:{offset:36,signature:"i(pp)"},xFileControl:{offset:40,signature:"i(pip)"},xSectorSize:{offset:44,signature:"i(p)"},xDeviceCharacteristics:{offset:48,signature:"i(p)"},xShmMap:{offset:52,signature:"i(piiip)"},xShmLock:{offset:56,signature:"i(piii)"},xShmBarrier:{offset:60,signature:"v(p)"},xShmUnmap:{offset:64,signature:"i(pi)"},xFetch:{offset:68,signature:"i(pjip)"},xUnfetch:{offset:72,signature:"i(pjp)"}},$={offset:0,signature:"p"};var _=function(a,b,c){if(null!=b){var d,e;if("object"!=typeof b&&"function"!=typeof b)throw TypeError("Object expected.");if(c){if(!Symbol.asyncDispose)throw TypeError("Symbol.asyncDispose is not defined.");d=b[Symbol.asyncDispose]}if(void 0===d){if(!Symbol.dispose)throw TypeError("Symbol.dispose is not defined.");d=b[Symbol.dispose],c&&(e=d)}if("function"!=typeof d)throw TypeError("Object not disposable.");e&&(d=function(){try{e.call(this)}catch(a){return Promise.reject(a)}}),a.stack.push({value:b,dispose:d,async:c})}else c&&a.stack.push({async:!0});return b},aa=(d="function"==typeof SuppressedError?SuppressedError:function(a,b,c){var d=Error(c);return d.name="SuppressedError",d.error=a,d.suppressed=b,d},function(a){function b(b){a.error=a.hasError?new d(b,a.error,"An error was suppressed during disposal."):b,a.hasError=!0}var c,e=0;return function d(){for(;c=a.stack.pop();)try{if(!c.async&&1===e)return e=0,a.stack.push(c),Promise.resolve().then(d);if(c.dispose){var f=c.dispose.call(c.value);if(c.async)return e|=2,Promise.resolve(f).then(d,function(a){return b(a),d()})}else e|=1}catch(a){b(a)}if(1===e)return a.hasError?Promise.reject(a.error):Promise.resolve();if(a.hasError)throw a.error}()});let ab=new TextEncoder,ac=new TextDecoder("utf-8",{ignoreBOM:!0}),ad=a=>b=>{let c=b>ag?0:a.sqliteWasm.exports.sqlite3_malloc(Math.max(1,b));return 0===c?(0,s.Y)({type:"SqliteNoMem",byteLength:b}):(0,s.N)(c)},ae=a=>b=>{let c=ab.encode(b),d=ad(a)(c.length+1);if(!d.ok)return d;let e=d.value,f=a.sqliteWasm.getHeapU8();return f.set(c,e),f[e+c.length]=0,(0,s.N)(e)},af=a=>b=>{let c=a.sqliteWasm.getHeapU8();return ac.decode(c.subarray(b,c.indexOf(0,b)))},ag=0x7fffffff,ah=a=>Number.isInteger(a)&&a>=-ag-1&&a<=ag;var ai=a.i(19266),aj=function(a,b,c){if(null!=b){var d,e;if("object"!=typeof b&&"function"!=typeof b)throw TypeError("Object expected.");if(c){if(!Symbol.asyncDispose)throw TypeError("Symbol.asyncDispose is not defined.");d=b[Symbol.asyncDispose]}if(void 0===d){if(!Symbol.dispose)throw TypeError("Symbol.dispose is not defined.");d=b[Symbol.dispose],c&&(e=d)}if("function"!=typeof d)throw TypeError("Object not disposable.");e&&(d=function(){try{e.call(this)}catch(a){return Promise.reject(a)}}),a.stack.push({value:b,dispose:d,async:c})}else c&&a.stack.push({async:!0});return b},ak=(e="function"==typeof SuppressedError?SuppressedError:function(a,b,c){var d=Error(c);return d.name="SuppressedError",d.error=a,d.suppressed=b,d},function(a){function b(b){a.error=a.hasError?new e(b,a.error,"An error was suppressed during disposal."):b,a.hasError=!0}var c,d=0;return function e(){for(;c=a.stack.pop();)try{if(!c.async&&1===d)return d=0,a.stack.push(c),Promise.resolve().then(e);if(c.dispose){var f=c.dispose.call(c.value);if(c.async)return d|=2,Promise.resolve(f).then(e,function(a){return b(a),e()})}else d|=1}catch(a){b(a)}if(1===d)return a.hasError?Promise.reject(a.error):Promise.resolve();if(a.hasError)throw a.error}()});let al="evolu-memory",am=(a,b,...c)=>{let d=a.exports[b];return"function"==typeof d?d(...c):0},an=()=>-52,ao=(a,b)=>{try{a(b)}catch(a){(0,u.N)(AggregateError([b,a],"ReportDefect failed while reporting a defect"))}},ap={env:{__handle_stack_overflow:()=>()=>{throw new WebAssembly.RuntimeError("SQLite's C stack overflowed.")},__syscall_chmod:()=>an,__syscall_faccessat:()=>an,__syscall_fchmod:()=>an,__syscall_fchown32:()=>an,__syscall_fcntl64:()=>an,__syscall_fstat64:()=>an,__syscall_ftruncate64:()=>an,__syscall_getcwd:()=>an,__syscall_ioctl:()=>an,__syscall_lstat64:()=>an,__syscall_mkdirat:()=>an,__syscall_newfstatat:()=>an,__syscall_openat:()=>an,__syscall_readlinkat:()=>an,__syscall_rmdir:()=>an,__syscall_stat64:()=>an,__syscall_unlinkat:()=>an,__syscall_utimensat:()=>an,_localtime_js:({getHeapDataView:a})=>(b,c)=>{let d=new Date(1e3*Number(b));if(Number.isNaN(d.getTime()))return 1;let e=a();for(let[a,b]of[d.getSeconds(),d.getMinutes(),d.getHours(),d.getDate(),d.getMonth(),d.getFullYear()-1900,0,0,0,0].entries())e.setInt32(c+4*a,b,!0);return 0},_tzset_js:()=>()=>{},emscripten_date_now:({time:a})=>()=>a.now(),emscripten_get_now:({time:a})=>()=>a.performance.now(),emscripten_resize_heap:({memory:a})=>b=>{try{return a.grow(Math.ceil(((b>>>0)-a.buffer.byteLength)/65536)),1}catch{return 0}},memory:({memory:a})=>a},wasi_snapshot_preview1:{clock_time_get:({time:a,getHeapDataView:b})=>(c,d,e)=>{if(c<0||c>3)return 28;let f=0===c?a.now():a.performance.now();return b().setBigInt64(e,1000n*BigInt(Math.round(1e3*f)),!0),0},environ_get:()=>()=>0,environ_sizes_get:({getHeapDataView:a})=>(b,c)=>{let d=a();return d.setUint32(b,0,!0),d.setUint32(c,0,!0),0},fd_close:()=>()=>52,fd_fdstat_get:()=>()=>52,fd_read:()=>()=>52,fd_seek:()=>()=>52,fd_sync:()=>()=>52,fd_write:({console:a,getHeapU8:b,getHeapDataView:c})=>{let d=new Map([a.log,a.error].map((a,b)=>[b+1,{write:a,decoder:new TextDecoder,line:""}]));return(a,e,f,g)=>{let h=d.get(a);if(null==h)return 8;let i=c(),j=0;for(let a=0;a<f;a++){let c=i.getUint32(e+8*a,!0),d=i.getUint32(e+8*a+4,!0);h.line+=h.decoder.decode(b().subarray(c,c+d),{stream:!0}),j+=d}let k=h.line.split("\n");for(let a of(h.line=k.pop(),k))h.write(a);return c().setUint32(g,j,!0),0}},random_get:({randomBytes:a,reportDefect:b,getHeapU8:c,isBroken:d,refuseIfBroken:e})=>(f,g)=>{try{let b=a.create(g);return e(),c().set(b,f),0}catch(a){if(a instanceof WebAssembly.RuntimeError||d())throw a;return ao(b,a),e(),29}}}},aq=a=>b=>{let c={stack:[],error:void 0,hasError:!1};try{let d=a.sqliteWasm.functionTable,e=ar.get(d)??[];ar.set(d,e);let f=b.map(({signature:a})=>{let b=/^([iv])\(([ipsjd]*)\)$/u.exec(a);if(null==b)throw Error(`Invalid wasm function signature: ${a}`);let[,c,d]=b;return[96,...az(Array.from(d,a=>[ax[a]])),...az("v"===c?[]:[[ax.i]])]}),g=b.map((a,b)=>aA(String(b))),h=new WebAssembly.Module(Uint8Array.from([...as,...aB(at,f),...aB(au,g.map((a,b)=>[...aA(""),...a,aw,...ay(b)])),...aB(av,g.map((a,b)=>[...a,aw,...ay(b)]))])),i=b.map(({signature:b,fn:c})=>{let d=b.startsWith("i"),e=d?1:void 0;return(...b)=>{try{let e=c(...b);if(a.sqliteWasm.isBroken()&&a.sqliteWasm.call(o.z),!d)return;if(void 0===e||"number"==typeof e)return e;throw TypeError(`A wasm function with an int result returned a ${typeof e}`)}catch(b){if(b instanceof WebAssembly.RuntimeError||a.sqliteWasm.isBroken())throw b;return ao(a.reportDefect,b),a.sqliteWasm.isBroken()&&a.sqliteWasm.call(o.z),e}}}),{exports:j}=new WebAssembly.Instance(h,{"":Object.fromEntries(i.entries())}),l=aj(c,new DisposableStack,!1),m=(0,k.p)(b,(a,b)=>{let c=e.pop()??d.grow(1);return l.defer(()=>{d.set(c,null),e.push(c)}),d.set(c,j[b]),c});return(0,o.d)({pointers:m},l)}catch(a){c.error=a,c.hasError=!0}finally{ak(c)}},ar=new WeakMap,as=[0,97,115,109,1,0,0,0],at=1,au=2,av=7,aw=0,ax={i:127,p:127,s:127,j:126,d:124},ay=a=>{let b=[];do{let c=127&a;a>>>=7,b.push(0===a?c:128|c)}while(0!==a)return b},az=a=>[...ay(a.length),...a.flat()],aA=a=>az(Array.from(a,a=>[a.charCodeAt(0)])),aB=(a,b)=>{let c=az(b);return[a,...ay(c.length),...c]};var aC=function(a,b,c){if(null!=b){var d,e;if("object"!=typeof b&&"function"!=typeof b)throw TypeError("Object expected.");if(c){if(!Symbol.asyncDispose)throw TypeError("Symbol.asyncDispose is not defined.");d=b[Symbol.asyncDispose]}if(void 0===d){if(!Symbol.dispose)throw TypeError("Symbol.dispose is not defined.");d=b[Symbol.dispose],c&&(e=d)}if("function"!=typeof d)throw TypeError("Object not disposable.");e&&(d=function(){try{e.call(this)}catch(a){return Promise.reject(a)}}),a.stack.push({value:b,dispose:d,async:c})}else c&&a.stack.push({async:!0});return b},aD=(f="function"==typeof SuppressedError?SuppressedError:function(a,b,c){var d=Error(c);return d.name="SuppressedError",d.error=a,d.suppressed=b,d},function(a){function b(b){a.error=a.hasError?new f(b,a.error,"An error was suppressed during disposal."):b,a.hasError=!0}var c,d=0;return function e(){for(;c=a.stack.pop();)try{if(!c.async&&1===d)return d=0,a.stack.push(c),Promise.resolve().then(e);if(c.dispose){var f=c.dispose.call(c.value);if(c.async)return d|=2,Promise.resolve(f).then(e,function(a){return b(a),e()})}else d|=1}catch(a){b(a)}if(1===d)return a.hasError?Promise.reject(a.error):Promise.resolve();if(a.hasError)throw a.error}()});w.uR;let aE=(a,b)=>{if((128&b)==0)return new Uint32Array(2);let c=0xdeadbeef,d=0x41c6ce57;for(let b of a)c=Math.imul(c^b,0x9e3779b1),d=Math.imul(d^b,104729);return Uint32Array.of(c>>>0,d>>>0)},aF=new TextEncoder,aG=new TextDecoder("utf-8",{ignoreBOM:!0}),aH=new WeakMap,aI=new WeakMap,aJ=(a,b,c)=>{let d=new Uint8Array(524);return aF.encodeInto(b,d.subarray(0,512)),new DataView(d.buffer).setUint32(512,c),d.set(new Uint8Array(aE(d.subarray(0,516),c).buffer),516),aN(a,d,0)},aK=a=>a.next().toString(36).slice(2),aL=(a,b)=>"object"==typeof a&&null!==a&&"name"in a&&a.name===b,aM=a=>aL(a,"NoModificationAllowedError")||aL(a,"InvalidStateError"),aN=(a,b,c)=>{let d=(0,s.U)(()=>a.write(b,{at:c}),a=>a);return d.ok?d.value===b.length?(0,s.N)():(0,s.Y)({type:"SqliteShortWrite",requested:b.length,written:d.value}):d},aO=a=>aL(a,"QuotaExceededError")||aP(a),aP=a=>"object"==typeof a&&null!==a&&"type"in a&&"SqliteShortWrite"===a.type,aQ=a=>{let b=(0,s.U)(()=>[new URL(a,"file://localhost/").pathname,new URL(`${a}-journal`,"file://localhost/").pathname],a=>a);if(!b.ok)return b;let[c,d]=b.value;return d!==`${c}-journal`?(0,s.Y)({type:"SahPoolInvalidPath",name:a}):(0,s.N)(c)};var aR=function(a,b,c){if(null!=b){var d,e;if("object"!=typeof b&&"function"!=typeof b)throw TypeError("Object expected.");if(c){if(!Symbol.asyncDispose)throw TypeError("Symbol.asyncDispose is not defined.");d=b[Symbol.asyncDispose]}if(void 0===d){if(!Symbol.dispose)throw TypeError("Symbol.dispose is not defined.");d=b[Symbol.dispose],c&&(e=d)}if("function"!=typeof d)throw TypeError("Object not disposable.");e&&(d=function(){try{e.call(this)}catch(a){return Promise.reject(a)}}),a.stack.push({value:b,dispose:d,async:c})}else c&&a.stack.push({async:!0});return b},aS=(g="function"==typeof SuppressedError?SuppressedError:function(a,b,c){var d=Error(c);return d.name="SuppressedError",d.error=a,d.suppressed=b,d},function(a){function b(b){a.error=a.hasError?new g(b,a.error,"An error was suppressed during disposal."):b,a.hasError=!0}var c,d=0;return function e(){for(;c=a.stack.pop();)try{if(!c.async&&1===d)return d=0,a.stack.push(c),Promise.resolve().then(e);if(c.dispose){var f=c.dispose.call(c.value);if(c.async)return d|=2,Promise.resolve(f).then(e,function(a){return b(a),e()})}else d|=1}catch(a){b(a)}if(1===d)return a.hasError?Promise.reject(a.error):Promise.resolve();if(a.hasError)throw a.error}()});let aT=(0,w.pk)("SqliteVfsPath",w.uR,a=>{let b=(0,s.U)(()=>new URL(a,"file://localhost/").pathname,()=>null);return b.ok&&b.value===a&&a.length<=498?(0,s.N)():(0,s.Y)({type:"SqliteVfsPath",value:a})},a=>`The value ${(0,X.f)(a.value)} is not a valid SqliteVfsPath.`),aU=a=>b=>{let c={stack:[],error:void 0,hasError:!1};try{let{call:d}=a.sqliteWasm,e="Memory"===b.type?null:b.vfs,f=0,g=a=>{f++;try{if(null==e)return d(a);let b=a0.get(e)??0;0===b&&e.clearFailure(),a0.set(e,b+1);try{return d(()=>(0===b&&a2(e),a()))}finally{a0.set(e,b)}}finally{f--}},h=aR(c,new DisposableStack,!1);return g(()=>{let c,i=a.sqliteWasm.exports.sqlite3_bind_blob,j=a.sqliteWasm.exports.sqlite3_bind_double,k=a.sqliteWasm.exports.sqlite3_bind_int,l=a.sqliteWasm.exports.sqlite3_bind_int64,m=a.sqliteWasm.exports.sqlite3_bind_null,n=a.sqliteWasm.exports.sqlite3_bind_parameter_count,p=a.sqliteWasm.exports.sqlite3_bind_text,r=a.sqliteWasm.exports.sqlite3_changes64,t=a.sqliteWasm.exports.sqlite3_clear_bindings,u=a.sqliteWasm.exports.sqlite3_close_v2,v=a.sqliteWasm.exports.sqlite3_column_blob,w=a.sqliteWasm.exports.sqlite3_column_bytes,x=a.sqliteWasm.exports.sqlite3_column_count,y=a.sqliteWasm.exports.sqlite3_column_double,z=a.sqliteWasm.exports.sqlite3_column_name,A=a.sqliteWasm.exports.sqlite3_column_text,B=a.sqliteWasm.exports.sqlite3_column_type,C=a.sqliteWasm.exports.sqlite3_errcode,D=a.sqliteWasm.exports.sqlite3_errmsg,E=a.sqliteWasm.exports.sqlite3_error_offset,F=a.sqliteWasm.exports.sqlite3_errstr,G=a.sqliteWasm.exports.sqlite3_extended_errcode,H=a.sqliteWasm.exports.sqlite3_finalize,I=a.sqliteWasm.exports.sqlite3_free,J=a.sqliteWasm.exports.sqlite3_get_autocommit,K=a.sqliteWasm.exports.sqlite3_prepare_v3,L=a.sqliteWasm.exports.sqlite3_reset,M=a.sqliteWasm.exports.sqlite3_serialize,N=a.sqliteWasm.exports.sqlite3_set_errmsg,O=a.sqliteWasm.exports.sqlite3_step,P=a.sqliteWasm.exports.sqlite3_stmt_readonly,Q=a.sqliteWasm.exports.sqlite3_stmt_status,R=a.sqliteWasm.exports.sqlite3_total_changes64,S=a.sqliteWasm.exports.evolu_codec_open,T=a.sqliteWasm.exports.evolu_codec_take_failure,U=a.sqliteWasm.exports.evolu_core_register,V=a.sqliteWasm.exports.evolu_skiplist_finalize,W=ad(a),X=ae(a),Y=(b,c)=>a.sqliteWasm.getHeapU8().slice(b,b+c),Z=af(a),$=(b,c)=>ac.decode(a.sqliteWasm.getHeapU8().subarray(b,b+c)),ag=(b,c)=>{a.sqliteWasm.getHeapU8().set(c,b)},ai=(b,c,d)=>ab.encodeInto(b,a.sqliteWasm.getHeapU8().subarray(c,c+d)).written,aj=new Set,ak=b=>{a.sqliteWasm.isBroken()||d(()=>I(b))},al=(a,b)=>{let c={stack:[],error:void 0,hasError:!1};try{return aR(c,new DisposableStack,!1).defer(()=>{ak(a)}),d(b)}catch(a){c.error=a,c.hasError=!0}finally{aS(c)}},am=(a,b)=>{let c=G(a),d=(255&c)==1&&("prepare"===b||"exec"===b||"step"===b)?E(a):-1;return{type:"SqliteError",operation:b,extendedCode:c,message:Z(D(a)),sqlOffset:d<0?null:d,cause:au(a)}},an=(a,b)=>({type:"SqliteError",operation:a,extendedCode:b,message:Z(F(b)),sqlOffset:null,cause:null}),ao=b=>a.sqliteWasm.getHeapDataView().getUint32(b,!0),ap=(a=>{let b={stack:[],error:void 0,hasError:!1};try{let c=ad(a)(16);if(!c.ok)return c;let d=null,e=0,f=_(b,new DisposableStack,!1);return f.defer(()=>{a.sqliteWasm.isBroken()||a.sqliteWasm.call(()=>{a.sqliteWasm.exports.sqlite3_free(c.value)})}),f.defer(()=>{let b=d;null==b||a.sqliteWasm.isBroken()||a.sqliteWasm.call(()=>{a.sqliteWasm.exports.sqlite3_free(b)})}),(0,s.N)((0,o.d)({out:c.value,reserve:b=>{if(null!=d){if(b<=e)return(0,s.N)(d);a.sqliteWasm.exports.sqlite3_free(d),d=null}let c=Math.max(b,2*e),f=ad(a)(c);return(!f.ok&&c>b&&(c=b,f=ad(a)(c)),f.ok)?(d=f.value,e=c,(0,s.N)(d)):(e=0,f)}},f))}catch(a){b.error=a,b.hasError=!0}finally{aa(b)}})(a);if(!ap.ok)return(0,s.Y)(an("open",7));let aq=ap.value;h.defer(()=>{aq[Symbol.dispose]()});let ar=aq.out+4,as=null,at=b=>{let c=aq.out+8;if(0!==T(b,c))return null;let d=a.sqliteWasm.getHeapDataView(),e=d.getInt32(c,!0);return 1===e?{type:"SqlitePageAuthenticationError",pageNumber:d.getUint32(c+4,!0)}:2===e?{type:"SqliteEncryptionUnsupported"}:3===e?{type:"SqliteRandomSourceError"}:null},au=a=>{if(null==e)return null;let b=at(a);return as??=b,e.getFailure()??(null==as?null:{type:"SqliteCodecFailure",error:as})},av=X("Memory"===b.type?":memory:":`${b.path}\0${b.vfs.vfsName}`);if(!av.ok)return(0,s.Y)(an("open",7));let aw=av.value;{let e={stack:[],error:void 0,hasError:!1};try{let f=aR(e,new DisposableStack,!1);if("Memory"===b.type)c=al(aw,()=>(0,a.sqliteWasm.exports.sqlite3_open_v2)(aw,aq.out,0x2000006,0));else{f.defer(()=>{ak(aw)});let e=0;if("EncryptedFile"===b.type){let{key:c}=b,g=d(()=>W(c.length));if(!g.ok)return(0,s.Y)(an("open",7));let h=g.value;f.defer(()=>{ak(h)}),f.defer(()=>{a.sqliteWasm.getHeapU8().fill(0,h,h+c.length)}),a.sqliteWasm.getHeapU8().set(c,h),e=h}let g=a.sqliteWasm.getHeapU8().indexOf(0,aw)+1;c=d(()=>S(aw,aq.out,g,e,bd))}}catch(a){e.error=a,e.hasError=!0}finally{aS(e)}}let ax=ao(aq.out);if(0===c&&"Memory"===b.type&&(c=U(ax)),0!==c){let a=0!==ax&&G(ax)===c?am(ax,"open"):{...an("open",c),cause:0===ax?null:au(ax)};return d(()=>u(ax)),(0,s.Y)(a)}if(h.defer(()=>{d(()=>{V(ax)}),d(()=>u(ax))}),null!=e){let a=a1.get(e)??new Set;a1.set(e,a);let b={drain:()=>{as=null,at(ax)}};a.add(b),h.defer(()=>{a.delete(b)})}h.defer(()=>{if(!a.sqliteWasm.isBroken())for(let a of aj)a[Symbol.dispose]()});let ay=(b,c)=>{if(!a_(b))return(0,s.Y)({type:"SqliteInvalidSqlText"});let d=3*b.length,e=W(d+1);if(!e.ok)return(0,s.Y)(an("prepare",7));let f=e.value;return al(f,()=>{let e=ai(b,f,d);if(a.sqliteWasm.getHeapU8()[f+e]=0,0!==K(ax,f,e+1,c,aq.out,ar))return(0,s.Y)(am(ax,"prepare"));let g=ao(aq.out);return 0===g?(0,s.Y)({type:"SqliteEmptySqlError"}):a3(a.sqliteWasm.getHeapU8(),ao(ar),f+e)?(0,s.N)(g):(H(g),(0,s.Y)({type:"SqliteMultipleStatementsError"}))})},az=b=>{let c=n(b),f=null,g=0,h=a=>{if(a.length!==c)return(0,s.Y)({type:"SqliteParameterCountError",expected:c,actual:a.length});let d=!1,e=null;for(let[c,f]of a.entries()){let a,g=c+1;if(null===f)a=m(b,g);else if("number"==typeof f)a=ah(f)?k(b,g,f):Number.isSafeInteger(f)?l(b,g,BigInt(f)):j(b,g,f);else if("string"==typeof f&&3*f.length<=bf){let c=aq.reserve(3*f.length);if(!c.ok){e=an("bind",7);break}let d=ai(f,c.value,3*f.length);a=p(b,g,c.value,d,-1)}else if("string"==typeof f){let c=(0,s.U)(()=>bg.encode(f));if(!c.ok){e=an("bind",7);break}let h=W(c.value.length);if(!h.ok){e=an("bind",7);break}ag(h.value,c.value),d=!0,a=p(b,g,h.value,c.value.length,33)}else if(f.length<=bf){let c=aq.reserve(f.length);if(!c.ok){e=an("bind",7);break}ag(c.value,f),a=i(b,g,c.value,f.length,-1)}else{let c=W(f.length);if(!c.ok){e=an("bind",7);break}ag(c.value,f),d=!0,a=i(b,g,c.value,f.length,33)}if(0!==a){e=am(ax,"bind");break}}return e?(d&&t(b),(0,s.Y)(e)):(0,s.N)(d)},u=a=>{let c,d=0;a:for(;100===(c=O(b));){let c=0===d?Q(b,5,0):g;if(null==f||c!==g){let a=[];for(let c=0;c<x(b);c++){let d=z(b,c);if(0===d)break a;a.push(Z(d))}f=a,g=c}let e=Object.create(q.W);for(let[a,c]of f.entries()){let d=B(b,a);switch(d){case 1:case 2:e[c]=y(b,a);break;case 3:{let d=A(b,a);if(0===d)break a;let f=a$($,d,w(b,a));if(null==f)break a;e[c]=f;break}case 4:{let d=v(b,a);if(0!==d){let f=a$(Y,d,w(b,a));if(null==f)break a;e[c]=f}else if(7===C(ax))break a;else e[c]=new Uint8Array;break}case 5:e[c]=null;break;default:(0,o.K)(d)}}if(d++,!a(e))return null}return 101===c?null:100===c?an("step",7):am(ax,"step")},D=a=>{let c=0===L(b)?null:am(ax,"step");return a&&t(b),c};return{parameterCount:c,run:a=>{let c=h(a);if(!c.ok)return c;let d=R(ax),e=[],f=u(a=>(e.push(a),!0));if(D(c.value),f)return(0,s.Y)(f);let g=R(ax)===d||0!==P(b)?0:Number(r(ax));return(0,s.N)({rows:e,changes:g})},iterate:(b,c)=>{let f=h(b);if(!f.ok)return{type:"Settled",result:(0,s.Y)(f.error)};let g=null,i=u(b=>{try{let f;if(null==e)f=c(b);else{let a=a0.get(e);a0.set(e,a-1);try{f=c(b),1===a&&(e.clearFailure(),d(()=>{a2(e)}))}finally{a0.set(e,a)}}return a.sqliteWasm.isBroken()&&a.sqliteWasm.call(o.z),f}catch(b){if(a.sqliteWasm.isBroken())throw b;return g={error:b},!1}}),j=D(f.value);if(g)return{type:"Thrown",error:g.error};let k=i??j;return{type:"Settled",result:k?(0,s.Y)(k):(0,s.N)()}}}},aA=a=>{if("Thrown"===a.type)throw a.error;return a.result},aB=(0,o.d)({prepare:a=>g(()=>{let b={stack:[],error:void 0,hasError:!1};try{let c=ay(a,1);if(!c.ok)return c;let e=c.value,f=az(e),h=!1,i=aR(b,new DisposableStack,!1);i.defer(()=>{aj.delete(j),d(()=>H(e))});let j=(0,o.d)({parameterCount:f.parameterCount,run:a=>{if(h)throw Error(aZ);h=!0;try{return g(()=>f.run(a))}finally{h=!1}},iterate:(a,b)=>{if(h)throw Error(aZ);h=!0;try{return aA(g(()=>f.iterate(a,b)))}finally{h=!1}}},i),k=j[Symbol.dispose];return j[Symbol.dispose]=()=>{if(h)throw Error(aZ);k()},aj.add(j),(0,s.N)(j)}catch(a){b.error=a,b.hasError=!0}finally{aS(b)}}),run:(a,b)=>g(()=>{let c=ay(a,0);if(!c.ok)return c;let d=az(c.value).run(b);return H(c.value),d}),iterate:(a,b,c)=>{let d=g(()=>{let d=ay(a,0);if(!d.ok)return{type:"Settled",result:(0,s.Y)(d.error)};let e=az(d.value).iterate(b,c);return H(d.value),e});return aA(d)},exec:b=>g(()=>{if(!a_(b))return(0,s.Y)({type:"SqliteInvalidSqlText"});let c=(0,s.U)(()=>bg.encode(b));if(!c.ok)return(0,s.Y)(an("exec",7));let d=W(c.value.length+1);if(!d.ok)return(0,s.Y)(an("exec",7));let e=d.value;return al(e,()=>{ag(e,c.value);let b=e+c.value.length+1;a.sqliteWasm.getHeapU8()[b-1]=0;let d=a=>{let b=am(ax,"exec");return null==b.sqlOffset?b:{...b,sqlOffset:a-e+b.sqlOffset}};for(let a=e;a<b-1;){let c;if(0!==K(ax,a,b-a,0,aq.out,ar))return(0,s.Y)(d(a));let e=ao(aq.out),f=a;if(a=ao(ar),0===e)continue;let g=n(e);if(0!==g)return H(e),(0,s.Y)({type:"SqliteParameterCountError",expected:g,actual:0});for(;100===(c=O(e)););let h=101===c?null:d(f);if(H(e),h)return(0,s.Y)(h)}return(0,s.N)()})}),export:()=>g(()=>{let b=W(8);if(!b.ok)return(0,s.Y)(an("export",7));let c=b.value;return al(c,()=>{N(ax,0,0);let b=M(ax,0,c,0),d=a.sqliteWasm.getHeapDataView().getBigInt64(c,!0);if(0===b)return 0!==C(ax)?(0,s.Y)(am(ax,"export")):0n===d?(0,s.N)(new Uint8Array):(0,s.Y)(an("export",7));let e=a$(Y,b,Number(d));I(b);let f=au(ax);return null!=f?(0,s.Y)({...an("export","SqliteCodecFailure"===f.type&&"SqlitePageAuthenticationError"===f.error.type?11:10),cause:f}):null==e?(0,s.Y)(an("export",7)):(0,s.N)(e)})}),isAutocommit:()=>d(()=>0!==J(ax))},h),aC=aB[Symbol.dispose];return aB[Symbol.dispose]=()=>{if(f>0)throw Error("A SqliteDatabase cannot be disposed while one of its operations runs.");aC()},(0,s.N)(aB)})}catch(a){c.error=a,c.hasError=!0}finally{aS(c)}},aV=(a,b)=>async c=>{let d,{subtleCrypto:e}=c.deps,f=new Uint8Array(2*a.length+3).fill(39);for(let[b,c]of(f[0]=120,a.entries()))f[2+2*b]=aY(c>>4),f[3+2*b]=aY(15&c);try{d=await e.importKey("raw",f,"PBKDF2",!1,["deriveBits"])}finally{f.fill(0)}let g=await e.deriveBits({name:"PBKDF2",hash:"SHA-512",salt:new Uint8Array(b),iterations:256e3},d,256);return(0,s.N)(new Uint8Array(g))},aW=(a,{vfs:b,path:c})=>a.cause?.type==="SqliteCodecFailure"&&"SqlitePageAuthenticationError"===a.cause.error.type&&(1===a.cause.error.pageNumber||b.getPaths().includes(`${c}-journal`)),aX=(a,b,c)=>a>=b&&a<=c&&(a&a-1)==0,aY=a=>a<10?48+a:87+a,aZ="A SqliteStatement cannot run or be disposed while it runs.",a$=(a,b,c)=>{try{return a(b,c)}catch{return null}},a_=a=>!a.includes("\0")&&a.isWellFormed(),a0=new WeakMap,a1=new WeakMap,a2=a=>{for(let b of a1.get(a)??[])b.drain()},a3=(a,b,c)=>{let d=b;for(;d<c;)switch(a[d]){case bc:d++;break;case a8:case a4:case a5:case a6:case a7:for(d++;d<c&&(a[d]===a8||a[d]>=a4&&a[d]<=a7);)d++;break;case 239:if(d+2>=c||187!==a[d+1]||191!==a[d+2])return!1;d+=3;break;case ba:if(d+1===c||a[d+1]!==ba)return!1;for(d+=2;d<c&&a[d]!==a5;)d++;break;case bb:{if(d+2>=c||a[d+1]!==a9)return!1;let b=d+2;for(;b+1<c&&(a[b]!==a9||a[b+1]!==bb);)b++;d=b+1<c?b+2:c;break}default:return!1}return!0},a4=9,a5=10,a6=12,a7=13,a8=32,a9=42,ba=45,bb=47,bc=59,bd=2,be=Uint8Array.of(217,213,5,249,32,161,99,215),bf=65536,bg=new TextEncoder,bh=new a.U(a.r(2381));var bi=function(a,b,c){if(null!=b){var d,e;if("object"!=typeof b&&"function"!=typeof b)throw TypeError("Object expected.");if(c){if(!Symbol.asyncDispose)throw TypeError("Symbol.asyncDispose is not defined.");d=b[Symbol.asyncDispose]}if(void 0===d){if(!Symbol.dispose)throw TypeError("Symbol.dispose is not defined.");d=b[Symbol.dispose],c&&(e=d)}if("function"!=typeof d)throw TypeError("Object not disposable.");e&&(d=function(){try{e.call(this)}catch(a){return Promise.reject(a)}}),a.stack.push({value:b,dispose:d,async:c})}else c&&a.stack.push({async:!0});return b},bj=(h="function"==typeof SuppressedError?SuppressedError:function(a,b,c){var d=Error(c);return d.name="SuppressedError",d.error=a,d.suppressed=b,d},function(a){function b(b){a.error=a.hasError?new h(b,a.error,"An error was suppressed during disposal."):b,a.hasError=!0}var c,d=0;return function e(){for(;c=a.stack.pop();)try{if(!c.async&&1===d)return d=0,a.stack.push(c),Promise.resolve().then(e);if(c.dispose){var f=c.dispose.call(c.value);if(c.async)return d|=2,Promise.resolve(f).then(e,function(a){return b(a),e()})}else d|=1}catch(a){b(a)}if(1===d)return a.hasError?Promise.reject(a.error):Promise.resolve();if(a.hasError)throw a.error}()});let bk=a=>a instanceof DOMException&&"NotFoundError"===a.name,bl=(a,b)=>(({directory:a,heldTimeout:b})=>async c=>{let d={stack:[],error:void 0,hasError:!1};try{let e,{opfsRoot:f,random:g,sqliteWasm:h,time:i}=c.deps,j=`opfs-sahpool:${a.join("/")}`,m=aH.get(h.functionTable)??new Set;if(aH.set(h.functionTable,m),m.has(j))return(0,s.Y)({type:"SahPoolAlreadyOpenError",directory:a});m.add(j);let n=aC(d,new DisposableStack,!1);n.defer(()=>{m.delete(j)});let p=a=>({type:"SahPoolSetupError",cause:a}),q=i.performance.now(),r=[];n.defer(()=>{for(let a of r)a.handle.close()});for(let d=50;;d=Math.min(2*d,1e3)){let g=await (0,s.u)(async()=>{let b=await f.getDirectory();for(let c of a)b=await b.getDirectoryHandle(c,{create:!0});b=await b.getDirectoryHandle(".opaque",{create:!0});let c=[];for await(let a of b.values())"file"===a.kind&&c.push(a);return{opaque:b,files:c}},p);if(!g.ok)return g;let{files:h}=g.value,j=await Promise.allSettled(h.map(async a=>a.createSyncAccessHandle())),l=[];for(let[a,b]of(0,k.Z)([h,j]))"fulfilled"===b.status?r.push({fileName:a.name,handle:b.value}):l.push({fileName:a.name,cause:b.reason});if(!(0,k.e)(l)){e=g.value.opaque;break}let m=l.find(({cause:a})=>aM(a));if(null==m)return(0,s.Y)(p(l[0].cause));if(null==b||(0,v.r)(q,i.performance.now())>=(0,v.Y)(b))return(0,s.Y)({type:"SahPoolHeldError",...m});for(let a of r.splice(0))a.handle.close();await c.ok((0,u.s)(d))}let t=new Map,w=new Set,x=new Map,y=await (0,s.u)(async()=>{let a=[];for(let b of r){let c=new Uint8Array(524),d=b.handle.getSize(),e=b.handle.read(c,{at:0}),f=Math.min(c.length,d);if(e<f)return(0,s.Y)({type:"SahPoolShortHeaderRead",requested:f,read:e});a.push({slot:b,size:d,header:c})}for(let{slot:b,size:c,header:d}of a){let a=new DataView(d.buffer).getUint32(512),e=d.subarray(0,516),f=aE(e,a),g=new Uint32Array(d.buffer,516,2),h=e.indexOf(0);if(h>0&&c>4096&&(8&a)==0||(0===h||(8&a)==0&&(542976&a)!=0)&&g[0]===f[0]&&g[1]===f[1])if(0===h)b.handle.truncate(4096),w.add(b);else{let a=aG.decode(e.subarray(0,h)),c=t.get(a);null!=c&&x.set(c,a),t.set(a,b)}else{let a=aJ(b.handle,"",0);if(!a.ok)return a;b.handle.flush(),b.handle.truncate(4096)}}for(;r.length<6;){let a=aK(g),b=await e.getFileHandle(a,{create:!0}),c=await b.createSyncAccessHandle();r.push({fileName:a,handle:c}),c.truncate(4096)}return(0,s.N)()},s.Y),z=y.ok?y.value:y.error;if(!z.ok)return(0,s.Y)(p(z.error));let A=new Map,B=new Map,C=null,D=a=>{let b=A.get(a);return(0,l.n)(null!=b,"The file is not open."),b},E=(a,b,c)=>{C??={type:"SqliteVfsFailure",method:a,path:b,error:c}},F=(a,b,c,d)=>{try{return d(b.slot.handle)}catch(d){return E(a,b.path,d),c}},G=aI.get(h.functionTable)??new Map;aI.set(h.functionTable,G);let H=G.get(j);if(null==H){let a=((a,b)=>{let{randomBytes:c,sqliteWasm:d,time:e}=a,f=null,g=(a,b)=>((0,l.n)(null!=f,"The pool is paused."),f[a](...b)),h=a=>(...b)=>g(a,b),{members:i}=Y,j=[["xOpen",(a,b,c,e,h)=>(d.getHeapDataView().setInt32(c+$.offset,0,!0),null==f)?14:g("xOpen",[a,b,c,e,h])],["xDelete",(...a)=>null==f?2570:g("xDelete",a)],["xAccess",(a,b,c,e)=>null!=f?g("xAccess",[a,b,c,e]):(d.getHeapDataView().setInt32(e,0,!0),0)],["xFullPathname",(a,b,c,e)=>{let f=d.getHeapU8(),g=f.indexOf(0,b)-b+1;return g>c?14:(f.copyWithin(e,b,b+g),0)}],["xRandomness",(a,b,e)=>{for(let a=0;a<b;a+=65536){let f=c.create(Math.min(65536,b-a));d.getHeapU8().set(f,e+a)}return b}],["xSleep",()=>0],["xCurrentTime",(a,b)=>(d.getHeapDataView().setFloat64(b,e.now()/864e5+2440587.5,!0),0)],["xGetLastError",()=>0],["xCurrentTimeInt64",(a,b)=>(d.getHeapDataView().setBigInt64(b,BigInt(e.now())+210866760000000n,!0),0)]],m=[["xClose",h("xClose")],["xRead",h("xRead")],["xWrite",h("xWrite")],["xTruncate",h("xTruncate")],["xSync",h("xSync")],["xFileSize",h("xFileSize")],["xLock",h("xLock")],["xUnlock",h("xUnlock")],["xCheckReservedLock",h("xCheckReservedLock")],["xFileControl",()=>12],["xSectorSize",()=>4096],["xDeviceCharacteristics",()=>0]],n=aF.encode(`evolu-raw:${b}\0`),o=d.call(()=>ad(a)(Y.sizeof+76+n.length));if(!o.ok)return o;let p=d.call(()=>ae(a)(b));if(!p.ok)return d.call(()=>{d.exports.sqlite3_free(o.value)}),p;let q=o.value,r=q+Y.sizeof,t=r+76,u=aq(a)([...(0,k.p)(j,([a,b])=>({signature:i[a].signature,fn:b})),...(0,k.p)(m,([a,b])=>({signature:Z[a].signature,fn:b}))]);return d.call(()=>{let b=d.getHeapU8();b.fill(0,q,t),b.set(n,t);let c=d.getHeapDataView();for(let[a,b]of[["iVersion",2],["szOsFile",4],["mxPathname",512],["zName",t]])c.setInt32(q+i[a].offset,b,!0);for(let[[a],b]of(0,k.Z)([j,u.pointers.slice(0,j.length)]))c.setInt32(q+i[a].offset,b,!0);for(let[[a],b]of(c.setInt32(r+Z.iVersion.offset,1,!0),(0,k.Z)([m,u.pointers.slice(j.length)])))c.setInt32(r+Z[a].offset,b,!0);let e=d.exports.sqlite3_vfs_register(q,0),g=0===e?(0,a.sqliteWasm.exports.evolu_codec_register)(p.value,t):e;return(0===e&&d.exports.sqlite3_vfs_unregister(q),d.exports.sqlite3_free(p.value),0!==g)?(u[Symbol.dispose](),d.exports.sqlite3_free(o.value),(0,s.Y)({type:"SqliteWasmInitializeError",code:g})):(0,s.N)({ioMethods:r,setMethods:a=>{f=a}})})})(c.deps,j);if(!a.ok)return(0,s.Y)(p(a.error));H=a.value,G.set(j,H)}let{ioMethods:I}=H,J=()=>{for(let a of w){let b=(0,s.U)(()=>a.handle.flush(),a=>a);if(!b.ok)return b;w.delete(a)}return(0,s.N)()},K=a=>{let b=t.get(a);if(null==b)return(0,s.N)(!1);let c=[...x].filter(([,b])=>b===a).map(([a])=>a);for(let a of(c.push(b),c)){let b=J();if(!b.ok)return b;let c=aJ(a.handle,"",0);if(!(c.ok||aP(c.error)&&c.error.written>0&&c.error.written<c.error.requested))return c;(0,s.U)(()=>a.handle.flush(),a=>a).ok||w.add(a),x.delete(a),(0,s.U)(()=>a.handle.truncate(4096),a=>a)}return t.delete(a),(0,s.N)(!0)},L=(a,b)=>{let c=D(a);if(c.lock<=b)return;let d=B.get(c.path);(0,l.n)(null!=d,"The path is not locked.");let e=0===b?d.shared-1:d.shared;0===e?B.delete(c.path):B.set(c.path,{level:c.lock>1?1:d.level,shared:e}),A.set(a,{...c,lock:b})},M=a=>aQ(af({sqliteWasm:h})(a));H.setMethods({xOpen:(a,b,c,d,e)=>{let f=af({sqliteWasm:h})(b),g=aQ(f);if(!g.ok)return E("xOpen",null,g.error),14;let i=g.value,j=()=>(E("xOpen",i,{type:"SahPoolInvalidPath",name:f}),14);if((256&d)!=0&&aF.encode(i).length>498)return j();let k=t.get(i);if(null!=k&&(20&d)==20)return 14;if(null==k&&(4&d)!=0){let a;if(a=i,!(aF.encode(a).length<511))return j();let b=new Set([...t.values(),...x.keys()]);if(k=r.find(a=>!b.has(a)),null==k)return E("xOpen",i,{type:"SahPoolFull",capacity:r.length}),14;let{handle:c}=k,e=(0,s.U)(()=>{c.getSize()>4096&&c.truncate(4096)},a=>a);if(!e.ok)return E("xOpen",i,e.error),aO(e.error)?13:14;w.add(k);let f=J();if(!f.ok)return E("xOpen",i,f.error),1034;let g=aJ(k.handle,i,128|d);if(!g.ok)return E("xOpen",i,g.error),aO(g.error)?13:14;t.set(i,k)}if(null==k)return 14;A.set(c,{path:i,slot:k,lock:0});let l=h.getHeapDataView();return l.setInt32(c+$.offset,I,!0),0!==e&&l.setInt32(e,d,!0),0},xDelete:(a,b,c)=>{let d=M(b);if(!d.ok)return E("xDelete",null,d.error),2570;let e=K(d.value);if(!e.ok)return E("xDelete",d.value,e.error),2570;if(0===c)return 0;let f=J();return f.ok?0:(E("xDelete",d.value,f.error),1290)},xAccess:(a,b,c,d)=>{let e=M(b);return h.getHeapDataView().setInt32(d,e.ok&&t.has(e.value)?1:0,!0),0},xClose:a=>(L(a,0),A.delete(a),0),xRead:(a,b,c,d)=>{let e=D(a);return F("xRead",e,266,a=>{let f=h.getHeapU8().subarray(b,b+c),g=4096+Number(d),i=a.read(f,{at:g});if(i===c)return 0;f.fill(0,i);let j=a.getSize();return g+i>=j?522:(E("xRead",e.path,{type:"SqliteShortRead",requested:Math.min(c,j-g),read:i}),266)})},xWrite:(a,b,c,d)=>{let e=D(a),f=aN(e.slot.handle,h.getHeapU8().subarray(b,b+c),4096+Number(d));return f.ok?0:(E("xWrite",e.path,f.error),aO(f.error)?13:778)},xTruncate:(a,b)=>{let c=D(a),d=J();return d.ok?F("xTruncate",c,1546,a=>(a.truncate(4096+Number(b)),0)):(E("xTruncate",c.path,d.error),1546)},xSync:a=>F("xSync",D(a),1034,a=>(a.flush(),0)),xFileSize:(a,b)=>F("xFileSize",D(a),1802,a=>{let c=a.getSize()-4096;return h.getHeapDataView().setBigInt64(b,BigInt(c),!0),0}),xLock:(a,b)=>{let c=D(a);if(c.lock>=b)return 0;let d=B.get(c.path)??{level:0,shared:0};return c.lock!==d.level&&(d.level>=3||b>1)?5:4===b&&d.shared>1?(2===c.lock&&(B.set(c.path,{...d,level:3}),A.set(a,{...c,lock:3})),5):(B.set(c.path,1===b?{level:0===d.level?b:d.level,shared:d.shared+1}:{...d,level:b}),A.set(a,{...c,lock:b}),0)},xUnlock:(a,b)=>(L(a,b),0),xCheckReservedLock:(a,b)=>{let c=B.get(D(a).path);return h.getHeapDataView().setInt32(b,+(null!=c&&c.level>1),!0),0}}),n.defer(()=>{H.setMethods(null)});let N=(0,o.d)({vfsName:j,getPaths:()=>[...t.keys()],read:(a,b,c)=>{let d=t.get(a);if(null==d)return(0,s.Y)({type:"SahPoolFileNotFound",path:a});let e=new Uint8Array(c),f=4096+b,g=a=>({type:"SqliteVfsIoError",cause:a}),h=(0,s.U)(()=>d.handle.read(e,{at:f}),g);if(!h.ok)return h;if(h.value===c)return(0,s.N)(e);let i=(0,s.U)(()=>d.handle.getSize(),g);return i.ok?f+h.value>=i.value?(0,s.N)(e.slice(0,h.value)):(0,s.Y)(g({type:"SqliteShortRead",requested:Math.min(c,i.value-f),read:h.value})):i},unlink:a=>{let b=[a,`${a}-journal`,`${a}-wal`];for(let c of A.values())if(b.includes(c.path))throw Error(`Cannot unlink ${a}, which is open.`);let c=!1;for(let[a,d]of b.entries()){let b=K(d);if(!b.ok)return(0,s.Y)({type:"SqliteVfsIoError",cause:b.error});0===a&&(c=b.value)}return(0,s.N)(c)},getFailure:()=>C,clearFailure:()=>{C=null}},n);return(0,s.N)({...N,[Symbol.dispose]:()=>{if(A.size>0&&!h.isBroken())throw Error("Cannot dispose a SahPool with an open file, because closing its handle would corrupt SQLite's state.");N[Symbol.dispose]()}})}catch(a){d.error=a,d.hasError=!0}finally{aD(d)}})({...b,directory:[`.${a}`]}),bm=aT.orThrow("/evolu1.db"),bn=a=>{if(a.ok)return a.value;let{error:b}=a;throw Error("message"in b&&"string"==typeof b.message?b.message:b.type,{cause:b})};var bo=a.i(70607),bp=a.i(24760);(0,i.f)();let bq=(0,bo.f)({...(0,bp.O)(),lockManager:navigator.locks,randomBytes:(0,j.o)()}),br={opfsRoot:navigator.storage,sqliteWasmLoad:bq(a=>{let b;return a((b=a.deps.nativeFetch(bh),async a=>{let c,d=a=>({type:"SqliteWasmCompileError",cause:a}),e=await (0,s.u)(async()=>{if(b instanceof WebAssembly.Module)return b;if(b instanceof ArrayBuffer||ArrayBuffer.isView(b))return WebAssembly.compile(b);let a=await b;if(!a.ok)throw TypeError(`Fetching the SQLite wasm failed with HTTP status ${a.status}.`);return"application/wasm"===a.headers.get("Content-Type")?WebAssembly.compileStreaming(a):WebAssembly.compile(await a.arrayBuffer())},d);if(!e.ok)return e;let f=e.value,g=WebAssembly.Module.imports(f).filter(a=>!Object.hasOwn(ap,a.module)||!Object.hasOwn(ap[a.module],a.name)).map(a=>`${a.module}.${a.name}`);if((0,k.e)(g))return(0,s.Y)({type:"SqliteWasmUnknownImport",imports:g});let h=(0,s.U)(()=>new WebAssembly.Memory({initial:256,maximum:32768}),d);if(!h.ok)return h;let i=h.value,j=new Uint8Array(i.buffer),l=new DataView(i.buffer),m=()=>(j.buffer!==i.buffer&&(j=new Uint8Array(i.buffer)),j),n=()=>(l.buffer!==i.buffer&&(l=new DataView(i.buffer)),l),o=null,p=()=>null!=o,r=()=>{if(o)throw Error("The SQLite wasm instance is broken: an exception escaped a wasm call.",{cause:o.error})},t={...a.deps,memory:i,getHeapU8:m,getHeapDataView:n,isBroken:p,refuseIfBroken:r},u=(0,q.v)(ap,a=>(0,q.v)(a,a=>a(t))),v=await (0,s.u)(async()=>{let a=await WebAssembly.instantiate(f,u);return am(a,"emscripten_stack_init"),am(a,"__set_stack_limits",am(a,"emscripten_stack_get_base"),am(a,"emscripten_stack_get_end")),am(a,"__wasm_call_ctors"),a},d);if(!v.ok)return v;let w=v.value,x=am(w,"sqlite3__wasm_enum_json"),y=m(),z=(0,ai.f)(0===x?Uint8Array.of(0):y.subarray(x,y.indexOf(0,x)+1)),A=new TextEncoder;for(let a of WebAssembly.Module.exports(f).map(a=>a.name).toSorted())z=(0,ai.f)(A.encode(`${a}\0`),z);if(0x3832febc!==z)return(0,s.Y)({type:"SqliteWasmBuildMismatch",expectedHash:0x3832febc,actualHash:z});let B=w.exports,C=B.sqlite3_initialize();if(0!==C)return(0,s.Y)({type:"SqliteWasmInitializeError",code:C});let D={exports:B,functionTable:w.exports.__indirect_function_table,getHeapU8:m,getHeapDataView:n,call:a=>{r();try{return a()}catch(a){throw o??={error:a},a}},isBroken:p},E=A.encode(`${al}\0`),F=ad({sqliteWasm:D})(Y.sizeof+E.length);if(!F.ok)return(0,s.Y)({type:"SqliteWasmInitializeError",code:7});let G=F.value,H=G+Y.sizeof,{members:I}=Y,J=[["xAccess",(a,b,c,d)=>(n().setInt32(d,0,!0),0)],["xDelete",()=>5898],["xFullPathname",()=>14],["xRandomness",(b,c,d)=>{for(let b=0;b<c;b+=65536){let e=a.deps.randomBytes.create(Math.min(65536,c-b));m().set(e,d+b)}return c}],["xSleep",()=>0],["xGetLastError",()=>0],["xCurrentTime",(a,b)=>(n().setFloat64(b,t.time.now()/864e5+2440587.5,!0),0)],["xCurrentTimeInt64",(a,b)=>(n().setBigInt64(b,BigInt(t.time.now())+210866760000000n,!0),0)]],K=(0,s.U)(()=>aq({...a.deps,sqliteWasm:D})((0,k.p)(J,([a,b])=>({signature:I[a].signature,fn:b}))),d);if(!K.ok)return K;let{pointers:L}=K.value;m().fill(0,G,H),m().set(E,H);let M=n();for(let[a,b]of[["iVersion",2],["szOsFile",4],["mxPathname",1024],["zName",H]])M.setInt32(G+I[a].offset,b,!0);for(let[[a],b]of(0,k.Z)([J,L]))M.setInt32(G+I[a].offset,b,!0);let N=B.sqlite3_vfs_register(G,0);if(0!==N)return(0,s.Y)({type:"SqliteWasmInitializeError",code:N});let O=(c={sqliteWasm:D},()=>c.sqliteWasm.call(()=>{let{exports:a}=c.sqliteWasm,b=a.sqlite3_initialize();if(0!==b)return(0,s.Y)({type:"SqliteWasmInitializeError",code:b});let d=ae(c)(`${al}\0kvvfs`);if(!d.ok)return(0,s.Y)({type:"SqliteWasmInitializeError",code:7});let e=a.sqlite3_vfs_find(d.value),f=a.sqlite3_vfs_find(d.value+al.length+1);if(a.sqlite3_free(d.value),0===e)return(0,s.Y)({type:"SqliteWasmInitializeError",code:21});0!==f&&a.sqlite3_vfs_unregister(f);let g=a.sqlite3_vfs_register(e,1);return 0!==g?(0,s.Y)({type:"SqliteWasmInitializeError",code:g}):(a.sqlite3_randomness(0,0),(0,s.N)())}))();return O.ok?(0,s.N)(D):O}),a.deps)}),subtleCrypto:crypto.subtle};bq((b=(0,bp.R)(self),async a=>{let c={stack:[],error:void 0,hasError:!1};try{let e=E(c,new AsyncDisposableStack,!0);e.use(b);let{deps:f}=a,g=await a.ok((0,u.h)(({resolve:a})=>{b.onMessage=b=>a((0,s.N)(b))})),h=e.use(f.createMessagePort(g.port));try{var d;let b,c,i,r,K;f.console.setLevel("silent"===g.consoleLevel?"error":g.consoleLevel);let L=e.use(f.createBroadcastChannel(g.consoleEntryOrErrorChannelName));if(e.defer(f.consoleStoreOutputEntry.subscribe(()=>{let a=f.consoleStoreOutputEntry.get();a&&(0,B.H)(L,a)})),"Delete"===g.mode){let b={stack:[],error:void 0,hasError:!1};try{if(!(await a((0,u.X)((0,u.h)(({resolve:a})=>{e.use((0,p.Q)(f)(g.name,()=>{a((0,s.N)())}))}),t.Y))).ok)return h.postMessage({type:"DeleteFailed",error:{type:"DatabaseHeldError",name:g.name}}),(0,s.N)();let{evolu7:c}=g,{evolu7DatabaseExists:d}=f,i=E(b,new AsyncDisposableStack,!0),j=null;if(c&&d){let b=await a(J(c.name,i),{...f,evolu7DatabaseExists:d});if(!b.ok)return h.postMessage({type:"DeleteFailed",error:b.error}),(0,s.N)();b.value?.appOwnerId===c.appOwnerId?j=b.value:await i.disposeAsync()}if(!await (0,p.b)(f)(g.attemptId))return(0,s.N)();let k=await a(f.deleteDatabaseFiles(g.name));if(!k.ok)return h.postMessage({type:"DeleteFailed",error:k.error}),(0,s.N)();if(c&&j){if(await j.sqlite[Symbol.asyncDispose](),!await (0,p.b)(f)(g.attemptId))return(0,s.N)();let b=await a(f.deleteDatabaseFiles(c.name));if(!b.ok)return h.postMessage({type:"DeleteFailed",error:b.error}),(0,s.N)()}return h.postMessage({type:"DatabaseDeleted"}),(0,s.N)()}catch(a){b.error=a,b.hasError=!0}finally{let a=F(b);a&&await a}}if(e.use(await a.ok((0,p.P)(g.name))),!await (0,p.b)(f)(g.gateId))return(0,s.N)();if(!g.memoryOnly&&f.waitForDatabaseRelease){let b=await a(f.waitForDatabaseRelease(g.name));if(!b.ok)return h.postMessage({type:"LeaderRefused",error:b.error}),(0,s.N)()}let Q=(0,t.X)(g.name,g.memoryOnly?{mode:"memory"}:{mode:"encrypted",encryptionKey:g.encryptionKey}),V=e.use(await a.ok(Q)),X=g.createFirstAppOwner?.evolu7Name??g.evolu7?.name,Y=e.use(new AsyncDisposableStack),Z=null,$=null;if(null!=X&&!g.memoryOnly&&f.evolu7DatabaseExists&&(null!=g.evolu7||0===V.exec(t.B`
            select 1 from pragma_table_info('evolu_version') limit 1;
          `).rows.length)){let b=await a(J(X,Y),{...f,evolu7DatabaseExists:f.evolu7DatabaseExists});if(!b.ok)return h.postMessage({type:"LeaderRefused",error:b.error}),(0,s.N)();if((Z=b.value)&&g.createFirstAppOwner){let{rows:a}=Z.sqlite.exec(t.B`select "appOwnerMnemonic" from evolu_config limit 1;`),b=a[0]?.appOwnerMnemonic;if(w.zu.is(b)){let a=(0,y.U)(b);(0,y.$)(a)===Z.appOwnerId&&($=a)}}}let _=Z&&Z.appOwnerId===g.evolu7?.appOwnerId?Z:null;_||await Y.disposeAsync();let aa=(0,C.P)({sqlite:V,...f}),ab={...f,sqlite:V,sqliteSchema:g.sqliteSchema,baseSqliteStorage:aa,timestampConfig:{maxDrift:D.Q}};g.memoryOnly||0!==V.exec(t.B`select 1 from sqlite_schema limit 1;`).rows.length||(V.exec(t.B`pragma auto_vacuum = full;`),V.exec(t.B`vacuum;`));let ac=V.transaction(()=>{let a,b,c,{rows:d}=V.exec(t.B`
            select "name" from pragma_table_info('evolu_version');
          `),e=new Set(d.map(a=>a.name)),h=0===e.size;if(h)c=(0,D.v)(ab),(({sqlite:a})=>b=>{for(let c of[t.B`
        create table evolu_version (
          "dbVersion" integer not null
        )
        strict;
      `,t.B`
        insert into evolu_version ("dbVersion")
        values (${G});
      `,t.B`
        create table evolu_config (
          "clock" blob not null
        )
        strict;
      `,t.B`
        insert into evolu_config ("clock")
        values (${(0,D.X)(b)});
      `,t.B`
        create table evolu_history (
          "ownerId" blob not null,
          "table" text not null,
          "id" blob not null,
          "column" text not null,
          "timestamp" blob not null,
          "value" any
        )
        strict;
      `,t.B`
        create index evolu_history_ownerId_timestamp
        on evolu_history ("ownerId", "timestamp");
      `,t.B`
        create unique index evolu_history_ownerId_table_id_column_timestampDesc
        on evolu_history ("ownerId", "table", "id", "column", "timestamp" desc);
      `,t.B`
        create table evolu_message_quarantine (
          "ownerId" blob not null,
          "timestamp" blob not null,
          "table" text not null,
          "id" blob not null,
          "column" text not null,
          "value" any,
          "reason" integer not null default ${t.B.raw(globalThis.String(A.M.Schema))},
          "origin" integer not null default ${t.B.raw(globalThis.String(A.V.ReceivedMessage))},
          "quarantinedAt" integer,
          primary key ("ownerId", "timestamp", "table", "id", "column")
        )
        strict;
      `])a.exec(c);(0,C.F)({sqlite:a}),a.exec(t.B`
      create index evolu_message_quarantine_reason_timestamp
      on evolu_message_quarantine ("reason", "timestamp");
    `)})(ab)(c);else{let a=(({sqlite:a})=>b=>{b.has("dbVersion")||a.exec(t.B`
        alter table evolu_version
        rename column "protocolVersion" to "dbVersion";
      `);let{rows:c}=a.exec(t.B`
      select "dbVersion" from evolu_version;
    `),d=c[0].dbVersion;return d>G?(0,s.Y)({type:"UnsupportedDbVersionError",storedVersion:d,supportedVersion:G}):(d<G&&(d<2&&I({sqlite:a}),a.exec(t.B`update evolu_version set "dbVersion" = ${G};`)),(0,s.N)())})(ab)(e);if(!a.ok)return a;let{rows:b}=V.exec(t.B`
              select "clock" from evolu_config limit 1;
            `);(0,l.k)(b),c=(0,D.L)((0,k.V)(b).clock)}if((0,A.q)(ab)(g.sqliteSchema),h&&g.createFirstAppOwner){let a=$??(0,y.n)(ab);S(ab)({ownerId:g.createFirstAppOwner.deviceOwnerId,...C.p.orThrow({table:x.e,id:(0,y.$)(a),values:{secret:a},isInsert:!0,isDelete:null})},f.time.now())}_&&((a=ab,(b,c)=>{let d=b.exec(t.B`
        select 1
        from sqlite_master
        where "type" = 'table' and "name" = 'evolu_message_quarantine';
      `).rows.length>0,e=null,f=null,g=[],h=[],i=()=>{if(!f||!(0,k.e)(g))return;let a=C.p.fromUnknown(O(g));a.ok&&h.push({timestamp:(0,D.L)(f),change:a.value}),g=[]},j=()=>{e&&(0,k.e)(h)&&(T(a)((0,y.L)(e),h,A.V.ReceivedMessage,c),h=[])};b.iterate(d?t.B`
            select "ownerId", "timestamp", "table", "id", "column", "value"
            from evolu_history
            union all
            select "ownerId", "timestamp", "table", "id", "column", "value"
            from evolu_message_quarantine
            order by "ownerId", "timestamp";
          `:t.B`
            select "ownerId", "timestamp", "table", "id", "column", "value"
            from evolu_history
            order by "ownerId", "timestamp";
          `,a=>{let{ownerId:b,timestamp:c,table:d,id:k,column:l,value:n}=(0,s.W)(M.fromUnknown(a));return e&&(0,m.B)(b,e)?f&&(0,m.B)(c,f)||(i(),h.length>=1e3&&j(),f=c):(i(),j(),e=b,f=c),("isDeleted"===l||t.x.is(n))&&g.push({table:d,id:k,column:l,value:n}),!0}),i(),j();let n=[];for(let[a,c]of(0,q.a)((0,t.f)({sqlite:b})().tables))(0,l.K)(c),(0,A.Y)(a)&&n.push([a,c]);if(!(0,k.e)(n))return;let o=a=>a.replaceAll(/[A-Z]+/gu,a=>a.toLowerCase()),p=a=>new Set(Array.from(a,o)),r=p(["id",...A.J]),u=(0,A.l)(a)(),v=new Map((0,q.a)(u.tables).map(([a,b])=>((0,l.K)(b),[o(a),{table:a,columns:p(b)}]))),w=new Map(n.map(([a,b])=>{let c=v.get(o(a)),d=new Set([...b].filter(a=>{let b=o(a);return!r.has(b)&&!c?.columns.has(b)}));return[a,{currentTable:c?.table??a,lacked:d}]}));(0,A.q)(a)({tables:Object.fromEntries(Array.from(w.values(),({currentTable:a,lacked:b})=>[a,b])),indexes:u.indexes},u);let x=new Set(["ownerId","id"]);for(let[c,d]of n){let e=t.B.identifier(c),f=[...d.difference(x)],g=w.get(c);(0,l.K)(g),b.iterate(t.B`select * from ${e};`,b=>{let{ownerId:c,id:d}=(0,s.W)(N.fromUnknown({ownerId:b.ownerId,id:b.id})),h=a.sqlite.prepared`
            insert into ${e} ("ownerId", "id")
            values (${c}, ${d})
            on conflict ("ownerId", "id") do nothing;
          `.changes>0;for(let i of f){if(!h&&!g.lacked.has(i))continue;let f="createdAt"===i&&null===b.createdAt?b.updatedAt:b[i];null!==f&&t.x.is(f)&&a.sqlite.prepared`
            update ${e}
            set ${t.B.identifier(i)} = ${f}
            where "ownerId" = ${c} and "id" = ${d};
          `}return!0})}})(_.sqlite,Math.max(f.time.now(),_.clock.millis)),1===(0,D.G)(_.clock,c)&&(c=_.clock,H(ab)(c)));let i=(b=ab,a=>{let c=b.time.now(),d=c+Math.floor(b.timestampConfig.maxDrift);(0,w.oV)(w.cf,d);let e=(0,D.X)({millis:(0,v.X)(d),counter:D.K,nodeId:D.H}),{rows:f}=b.sqlite.exec(t.B`
      select distinct "timestamp"
      from evolu_message_quarantine
      where
        "reason" = ${A.M.TimestampDrift}
        and "timestamp" <= ${e}
      order by "timestamp";
    `);if(0===f.length)return null;let g=(0,D.c)(b),h=a;for(let{timestamp:a}of f){let b=g(h,(0,D.L)(a),c);b.ok?h=b.value:((0,l.n)("local"===b.error.cause,"The query bound excludes remote drift at the captured time."),h=b.error.timestamp)}return b.sqlite.exec(t.B`
      update evolu_message_quarantine
      set "reason" = ${A.M.Schema}
      where
        "reason" = ${A.M.TimestampDrift}
        and "timestamp" <= ${e};
    `),h})(c);return i&&(c=i,H(ab)(i)),(a=>{let{rows:b}=a.sqlite.exec(t.B`
    select "ownerId", "timestamp", "table", "id", "column", "value"
    from evolu_message_quarantine
    where "reason" = ${A.M.Schema};
  `);for(let c of b)P(a)(c.table,c.column,c.value)&&(R(a)(c.ownerId,(0,y.L)(c.ownerId),c.table,c.id,(0,w.dR)(c.id),c.column,c.value,c.timestamp),a.sqlite.prepared`
      delete from evolu_message_quarantine
      where
        "ownerId" = ${c.ownerId}
        and "timestamp" = ${c.timestamp}
        and "table" = ${c.table}
        and "id" = ${c.id}
        and "column" = ${c.column};
    `)})(ab),(0,s.N)(c)});if(!ac.ok)return h.postMessage({type:"LeaderRefused",error:ac.error}),(0,s.N)();let ad=ac.value;if(_&&null!=X){await _.sqlite[Symbol.asyncDispose]();let b=await a(f.deleteDatabaseFiles(X));if(!b.ok)return h.postMessage({type:"LeaderRefused",error:b.error}),(0,s.N)()}if(await Y.disposeAsync(),!g.memoryOnly){let{rows:b}=V.exec(t.B`
          select
            (select auto_vacuum from pragma_auto_vacuum) as "autoVacuum",
            (
              (select page_count from pragma_page_count) -
                (select freelist_count from pragma_freelist_count)
            ) * (select page_size from pragma_page_size) as "size";
        `);if(1!==b[0].autoVacuum&&b[0].size<=0x6400000){try{V.exec(t.B`pragma auto_vacuum = full;`),V.exec(t.B`vacuum;`)}catch(a){f.console.warn("The database keeps the pages deletions free, because switching it to auto_vacuum failed.",a)}await V[Symbol.asyncDispose](),V=e.use(await a.ok(Q)),aa=(0,C.P)({sqlite:V,...f}),ab={...ab,sqlite:V,baseSqliteStorage:aa}}}let ae=(d={...ab,xChaCha20Poly1305:f.xChaCha20Poly1305??(0,j.q)()},c=null,i=!1,r=null,K=()=>((0,l.K)(c,"ClientStorage encryption key must be set"),c),{...d.baseSqliteStorage,setRequestContext:(a,d)=>{c=a,b=d,i=!1,r=null},didWriteMessages:()=>i,skippedError:()=>r,onChangeTooLarge:a=>{r??=a},writeMessages:(a,c)=>()=>{let e=[],f=K();for(let a of c){let b=(0,z.w)(d)(a,f);if(!b.ok){r??=b.error;continue}e.push({timestamp:a.timestamp,change:b.value})}if(!(0,k.e)(e))return(0,s.N)();(0,l.K)(b);let{clock:g,now:h}=b,j=g.get(),m=(0,D.c)(d);for(let a of e){let b=m(j,a.timestamp,h);if(b.ok)j=b.value;else{if("remote"===b.error.cause)continue;j=b.error.timestamp}}let o=!1,p=(0,s.U)(()=>{d.sqlite.transaction(()=>{o=T(d)((0,y.L)(a),e,A.V.ReceivedMessage,h),H(d)(j)})},n.a);return p.ok?(g.set(j),o&&(i=!0),(0,s.N)()):p},readDbChange:(a,b)=>{let{rows:c}=d.sqlite.prepared`
        select "table", "id", "column", "value"
        from evolu_history
        where "ownerId" = ${a} and "timestamp" = ${b}
        union all
        select "table", "id", "column", "value"
        from evolu_message_quarantine
        where "ownerId" = ${a} and "timestamp" = ${b};
      `;(0,l.k)(c,"Every timestamp must have rows");let e={timestamp:(0,D.L)(b),change:(0,s.W)(C.p.fromUnknown(O(c)))};return(0,z.$)(d)(e,K())}}),af=e.use(a.create({storage:ae})),ag=a=>(0,s.U)(()=>{let b=(0,y._)(a);V.transaction(()=>{let{rows:c}=V.exec(t.B`
              select m.name
              from sqlite_master as m
              join pragma_table_info(m.name) as c on c.name = 'ownerId'
              where
                m.type = 'table'
                and m.name not in
                  (
                    'evolu_history',
                    'evolu_message_quarantine',
                    'evolu_timestamp',
                    'evolu_usage'
                  );
            `);for(let{name:b}of c)V.exec(t.B`
                delete from ${t.B.identifier(b)}
                where "ownerId" = ${a};
              `);V.exec(t.B`
              delete from evolu_history
              where "ownerId" = ${b};
            `),V.exec(t.B`
              delete from evolu_message_quarantine
              where "ownerId" = ${b};
            `),aa.deleteOwner(b)})},n.a);return h.postMessage({type:"LeaderAcquired",clock:ad}),await a.ok((0,u.h)(({resolve:a,reject:b})=>{h.onMessage=c=>{try{if("Dispose"===c.type)return void a((0,s.N)());let{attemptId:b}=c,d=a=>{h.postMessage({type:"OnQueuedResponse",attemptId:b,response:a},"ForEvolu"===a.type&&"Export"===a.message.type?[a.message.file.buffer]:void 0)};if("clock"in c){let{clock:a,now:b}=c,e=a,f={now:b,clock:{get:()=>e,set:a=>{e=a}}},g=c.request;if("ForSharedWorker"===g.type){let{owner:a,inputMessage:b,continues:c}=g.message;af(async e=>{ae.setRequestContext(a.encryptionKey,f);let g=await e((0,z.n)(b,{...c&&{writeKey:a.writeKey},onChangeTooLarge:ae.onChangeTooLarge}));return d({type:"ForSharedWorker",message:{type:"ApplySyncMessage",clock:f.clock.get(),ownerId:a.id,didWriteMessages:ae.didWriteMessages(),skippedError:ae.skippedError(),result:g}}),(0,s.N)()})}else{let a=(0,s.U)(()=>{let a;return(a={...ab,clock:f.clock},(b,c)=>(0,s.V)(a.sqlite.transaction(()=>{let d=new Map,e=a.clock.get();for(let f of b.changes){if((0,A.Y)(f.table)){S(a)(f,c);continue}let b=(0,D.u)(a)(e,c);e=b.ok?b.value:b.error.timestamp;let{ownerId:g,...h}=f,i={timestamp:e,change:h},j=d.get(g);j?j.push(i):d.set(g,[i])}for(let[b,e]of d)T(a)(b,e,A.V.LocalMutation,c);return d.size>0&&H(a)(e),(0,s.N)({type:"Mutate",clock:e,messagesByOwnerId:d,rowsByQuery:W(a)(b.subscribedQueries)})})))(g.message,b)},n.a);d({type:"ForEvolu",id:g.id,message:a.ok?a.value:{type:"MutateFailed",error:a.error}})}return}let e=c.request;if("ForSharedWorker"===e.type){if("HasAppOwner"===e.message.type){let{ownerId:a}=e.message,b=(0,s.U)(()=>V.exec(t.B`
                        select 1
                        from ${t.B.identifier(x.e)}
                        where "id" = ${a};
                      `).rows.length>0,n.a);b.ok||f.console.error(b.error),d({type:"ForSharedWorker",message:{type:"HasAppOwner",result:b}});return}if("DeleteOwner"===e.message.type)return void d({type:"ForSharedWorker",message:{type:"DeleteOwner",result:ag(e.message.ownerId)}});let a=new Map,b=new Set;for(let c of e.message.owners){ae.setRequestContext(c.encryptionKey);try{a.set(c.id,(0,z.f)({storage:ae})(c.id,z._.Subscribe))}catch(a){f.console.error(a),b.add(c.id)}}d({type:"ForSharedWorker",message:{type:"CreateSyncMessages",protocolMessagesByOwnerId:a,failedOwnerIds:b}});return}if("Query"===e.message.type){(0,s.U)(()=>V.prepared`begin;`);let a=W(ab)(e.message.queries);(0,s.U)(()=>V.prepared`commit;`),d({type:"ForEvolu",id:e.id,message:{type:"Query",rowsByQuery:a}});return}if("Export"===e.message.type){let a=(0,s.U)(()=>V.export(),n.a);d({type:"ForEvolu",id:e.id,message:a.ok?{type:"Export",file:a.value}:{type:"ExportFailed",error:a.error}});return}if("DeleteOwner"===e.message.type){let a=ag(e.message.ownerId);d({type:"ForEvolu",id:e.id,message:a.ok?{type:"OwnerDeleted"}:{type:"DeleteOwnerFailed",error:a.error}});return}if("LoadOwnerUsage"===e.message.type){let a,b=(a=e.message.ownerId,(0,s.U)(()=>{let b,c=(0,y._)(a),{rows:d}=V.exec(t.B`
            select "storedBytes"
            from evolu_usage
            where "ownerId" = ${c};
          `);if(!(0,k.e)(d))return null;let e=(0,k.V)(d);if(e.storedBytes!==U)return{storedBytes:e.storedBytes};let f=(b={sqlite:V},a=>{let c=0,d=null,e=[],f=()=>{if(!d||!(0,k.e)(e))return;let a=C.p.fromUnknown(O(e));a.ok&&(c+=(0,z.j)({timestamp:(0,D.L)(d),change:a.value})),e=[]};return b.sqlite.iterate(t.B`
        select "timestamp", "table", "id", "column", "value"
        from evolu_history
        where "ownerId" = ${a}
        union all
        select "timestamp", "table", "id", "column", "value"
        from evolu_message_quarantine
        where "ownerId" = ${a}
        order by "timestamp";
      `,a=>{let b=a.timestamp;return d&&(0,m.B)(b,d)||(f(),d=b),("isDeleted"===a.column||t.x.is(a.value))&&e.push({table:a.table,id:a.id,column:a.column,value:a.value}),!0}),f(),c})(c);return(0,s.U)(()=>V.exec(t.B`
              update evolu_usage
              set "storedBytes" = ${f}
              where "ownerId" = ${c};
            `)),{storedBytes:f}},n.a));d({type:"ForEvolu",id:e.id,message:b.ok?{type:"OwnerUsage",usage:b.value}:{type:"LoadOwnerUsageFailed",error:b.error}});return}(0,o.K)(e.message)}catch(a){b(a)}};let c=(0,p.Q)(f)(g.sharedWorkerId,()=>a((0,s.N)()));return()=>{h.onMessage=null,c[Symbol.dispose]()}})),(0,s.N)()}catch(a){throw u.b.is(a)&&"PanicAbortReason"!==a.reason.type||h.postMessage({type:"LeaderRefused",error:(0,n.a)((0,n.N)(a))}),a}}catch(a){c.error=a,c.hasError=!0}finally{let a=F(c);a&&await a}}),{...bq.deps,createSqliteDriver:(a,b)=>async c=>{let d={stack:[],error:void 0,hasError:!1};try{let e,f=bn(await br.sqliteWasmLoad),g={...br,sqliteWasm:f},h=!1,i=bi(d,new DisposableStack,!1),j=async()=>{let b=i.use(bn(await c(bl(a),g)));return i.defer(()=>{h&&bn(b.unlink(bm))}),b};switch(b?.mode){case"memory":e=i.use(bn(aU(g)({type:"Memory"})));break;case"encrypted":{let a,d=bn(await c((a={type:"EncryptedFile",vfs:await j(),path:bm,key:b.encryptionKey},async b=>{let{vfs:c,path:d}=a,e=aU(b.deps),f=e(a);if(f.ok)return(0,s.N)({database:f.value,keyDerivation:"Raw"});if(!aW(f.error,a))return(0,s.Y)(f.error);let g=c.read(d,0,16);if(!g.ok)return(0,l.n)("SqliteVfsIoError"===g.error.type,"The pool has the file the raw key failed to open."),(0,s.Y)(g.error);if(g.value.length<16)return(0,s.Y)(f.error);let h=[g.value],i=(a,b)=>{let e=c.read(`${d}-journal`,a,b);return e.ok?(0,s.N)(e.value.length===b?e.value:null):"SahPoolFileNotFound"===e.error.type?(0,s.N)(null):(0,s.Y)(e.error)},j=a=>new DataView(a.buffer,a.byteOffset,a.byteLength);b:{let a=i(0,28);if(!a.ok)return a;if(null==a.value)break b;let b=j(a.value),c=b.getUint32(20),d=b.getUint32(24);if(0===b.getUint32(16)||!aX(c,32,65536)||!aX(d,512,65536))break b;let e=Math.floor(0x40000000/d)+1,f=d+8,k=0,l=0;for(;;){for(;0===l;){let a=i(k=Math.ceil(k/c)*c,c);if(!a.ok)return a;if(null==a.value||!(0,m.B)(a.value.subarray(0,8),be))break b;k+=c;let b=j(a.value).getUint32(8);l=0xffffffff===b?1/0:b}let a=i(k,f);if(!a.ok)return a;if(null==a.value)break b;let b=j(a.value).getUint32(0);if(k+=f,l--,0===b||b===e)break b;if(1===b){let b=a.value.slice(4,20);(0,m.B)(b,g.value)||h.push(b);break b}}}for(let c of h){let d,f=await b.ok(aV(a.key,c));try{d=e({...a,key:f})}finally{f.fill(0)}if(d.ok)return(0,s.N)({database:d.value,keyDerivation:"Legacy224"});if(!aW(d.error,a))return(0,s.Y)(d.error)}return(0,s.Y)(f.error)}),g));e=i.use(d.database),bn(e.exec("pragma journal_size_limit = 0; pragma locking_mode = exclusive; begin exclusive; commit;"));break}case void 0:e=i.use(bn(aU(g)({type:"File",vfs:await j(),path:bm})));break;default:(0,o.K)(b)}let k=i.move();return(0,s.N)({exec:a=>bn(e.run(a.sql,a.parameters)),prepare:a=>{let b={stack:[],error:void 0,hasError:!1};try{let c=bi(b,new DisposableStack,!1),d=c.use(bn(e.prepare(a)));return(0,o.d)({exec:a=>bn(d.run(a))},c)}catch(a){b.error=a,b.hasError=!0}finally{bj(b)}},iterate:(a,b)=>{bn(e.iterate(a.sql,a.parameters,b))},export:()=>bn(e.export()),deleteDatabase:()=>{h=!0,k.dispose()},[Symbol.dispose]:()=>{k.dispose()}})}catch(a){d.error=a,d.hasError=!0}finally{bj(d)}},evolu7DatabaseExists:a=>{let b=`.${a}`;return()=>(0,s.u)(async()=>{for await(let a of(await br.opfsRoot.getDirectory()).values())if("directory"===a.kind&&a.name===b)return!0;return!1},n.a)},deleteDatabaseFiles:a=>async b=>{let c=`.${a}`,d=await (0,s.u)(()=>br.opfsRoot.getDirectory(),n.a);if(!d.ok)return d;let e=await (0,s.u)(()=>d.value.getDirectoryHandle(c),a=>bk(a)?(0,s.N)():(0,s.Y)((0,n.a)(a)));if(!e.ok)return e.error;let f=await br.sqliteWasmLoad;if(!f.ok)return(0,s.Y)((0,n.a)(f.error));let g=await b(bl(a,{heldTimeout:t.Y}),{...br,sqliteWasm:f.value});if(!g.ok)return(0,s.Y)("SahPoolHeldError"===g.error.type?{type:"DatabaseHeldError",name:a}:(0,n.a)(g.error));let h=g.value,i=(0,s.U)(()=>h.unlink(bm),n.a),j=(0,s.U)(()=>{h[Symbol.dispose]()},n.a);if(!i.ok)return i;if(!i.value.ok)return(0,s.Y)((0,n.a)(i.value.error));if(!j.ok)return j;let k=await (0,s.u)(()=>d.value.removeEntry(c,{recursive:!0}),a=>bk(a)?(0,s.N)():(0,s.Y)((0,n.a)(a)));return k.ok?(0,s.N)():k.error},waitForDatabaseRelease:a=>async b=>{let c={stack:[],error:void 0,hasError:!1};try{let d=bn(await br.sqliteWasmLoad),e=await b(bl(a,{heldTimeout:t.Y}),{...br,sqliteWasm:d});if(!e.ok&&"SahPoolHeldError"===e.error.type)return(0,s.Y)({type:"DatabaseHeldError",name:a});return bi(c,bn(e),!1),(0,s.N)()}catch(a){c.error=a,c.hasError=!0}finally{bj(c)}}}),self.postMessage(null),a.s([],30893)},2381,a=>{a.q("/demo/ks/_next/static/media/sqlite3.32t_sbg421k7n.wasm")}]);