module.exports=[88688,83272,e=>{"use strict";let t=Symbol.for("__cloudflare-context__");function n(e={async:!1}){return e.async?r():function(){let e=o();if(e)return e;if(function(){let e=globalThis;return e.__NEXT_DATA__?.nextExport===!0}())throw Error("\n\nERROR: `getCloudflareContext` has been called in sync mode in either a static route or at the top level of a non-static one, both cases are not allowed but can be solved by either:\n  - make sure that the call is not at the top level and that the route is not static\n  - call `getCloudflareContext({async: true})` to use the `async` mode\n  - avoid calling `getCloudflareContext` in the route\n");throw Error(i)}()}function o(){return globalThis[t]}async function r(){let e=o();if(e)return e;{var n;let e=await l();return n=e,globalThis[t]=n,e}}async function l(e){let{getPlatformProxy:t}=await import(`${"__wrangler".replaceAll("_","")}`),n=e?.environment??process.env.NEXT_DEV_WRANGLER_ENV,{env:o,cf:r,ctx:l}=await t({...e,envFiles:[],environment:n});return{env:o,cf:r,ctx:l}}let i=`

ERROR: \`getCloudflareContext\` has been called without having called \`initOpenNextCloudflareForDev\` from the Next.js config file.
You should update your Next.js config file as shown below:

   \`\`\`
   // next.config.mjs

   import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

   initOpenNextCloudflareForDev();

   const nextConfig = { ... };
   export default nextConfig;
   \`\`\`

`;e.s(["f",0,n],83272),e.s(["b",0,/^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm|mov)$/,"n",0,/^[a-f0-9-]{36}$/,"o",0,12,"e",0,0xa00000,"L",0,0x5f00000,"A",0,3,"B",0,8,"R",0,{"image/jpeg":"jpg","image/png":"png","image/webp":"webp"},"z",0,{"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"},"r",0,function(){let e=n().env;if(!e.MEDIA)throw Error("MEDIA bucket binding is missing");return e.MEDIA}],88688)}];

//# sourceMappingURL=lib_mediaServer_ts_0vasajkpeu80w._.js.map