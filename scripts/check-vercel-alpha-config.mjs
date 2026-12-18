const {VERCEL_TOKEN:token,VERCEL_PROJECT_ID:project,VERCEL_ORG_ID:team}=process.env;
if(!token||!project||!team)throw Error('Missing Vercel credentials');
const url=new URL('https://api.vercel.com/v9/projects/'+encodeURIComponent(project)+'/env');
if(team.startsWith('team_'))url.searchParams.set('teamId',team);
const response=await fetch(url,{headers:{Authorization:'Bearer '+token}});
if(!response.ok)throw Error('Cannot inspect project environment configuration');
const data=await response.json();
const target=process.argv[2]||'production';
const required=['HEX_AUTH_NAMESPACE','HEX_SESSION_SECRET','HEX_REDIS_REST_URL','HEX_REDIS_REST_TOKEN'];
for(const name of required){
 if(!data.envs?.some(e=>e.key===name&&e.target?.includes(target)))throw Error('Missing production environment variable '+name);
}
console.log('Verified required alpha environment variable names');
