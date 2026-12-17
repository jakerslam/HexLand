// Fail closed before uploading any game files.
const {VERCEL_TOKEN:token,VERCEL_PROJECT_ID:project,VERCEL_ORG_ID:team}=process.env;
if(!token||!project||!team)throw Error('Missing Vercel token, project ID or organization ID');
const url=new URL('https://api.vercel.com/v9/projects/'+encodeURIComponent(project));
if(team.startsWith('team_'))url.searchParams.set('teamId',team);
const response=await fetch(url,{headers:{Authorization:'Bearer '+token}});
if(!response.ok)throw Error('Cannot verify Vercel project protection ('+response.status+')');
const data=await response.json();
if(data.ssoProtection?.deploymentType!=='all')throw Error('Vercel Authentication must protect All Deployments before upload');
console.log('Verified Vercel Authentication covers all deployments for project '+data.id);
