// Optional browser integration. Build a public preview without loading a player save.
;(async()=>{
 try{
  const context=document.modelContext
  if(typeof context?.registerTool!=='function')return

  // Kept independent of the game on the landing pages. tests/webmcp.cjs
  // checks each timing and default round count against the playable app.
  const presets={
   easy:[4,0,6,0,6],box:[4,4,4,4,4],even:[5,0,5,0,30],
   '478':[4,7,8,0,4],'669':[6,6,9,0,15],grc:[5,3,5,2,8]
  }
  const phases=['inhale','hold','exhale','rest']
  const seconds=minimum=>({type:'number',minimum,maximum:30,multipleOf:0.5})
  const properties={
   preset:{type:'string',enum:Object.keys(presets)},
   inhale:seconds(0.5),hold:seconds(0),exhale:seconds(0.5),rest:seconds(0),
   rounds:{type:'integer',minimum:1,maximum:100},
   night:{type:'boolean',description:'Request red night mode.'},
   mute:{type:'boolean',description:'Request a muted preview.'}
  }
  await context.registerTool({
   name:'create_breathwork_link',
   description:'Return a lung.work preview URL and timing in seconds. Choose a preset or supply inhale and exhale, with optional hold after inhale and rest after exhale. Custom timing defaults to six rounds. The player decides when to start.',
   annotations:{readOnlyHint:true},
   inputSchema:{
    type:'object',properties,additionalProperties:false,
    oneOf:[
     {required:['preset'],not:{anyOf:phases.map(key=>({required:[key]}))}},
     {required:['inhale','exhale'],not:{required:['preset']}}
    ]
   },
   async execute(input){
    // Validate here too. A browser agent may pass arguments without checking the schema.
    if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(key=>!Object.hasOwn(properties,key)))
     return {error:'Use only a preset or breath times, rounds, night and mute.'}
    const has=key=>Object.hasOwn(input,key)
    const url=new URL('https://lung.work/play/')
    let timing
    if(has('preset')){
     if(typeof input.preset!=='string'||!Object.hasOwn(presets,input.preset)||phases.some(has))
      return {error:'Choose one preset without custom times, or omit preset.'}
     timing=presets[input.preset]
     url.searchParams.set('preset',input.preset)
    }else{
     timing=phases.map(key=>has(key)?input[key]:0)
     if(timing.some((n,i)=>!Number.isFinite(n)||n<properties[phases[i]].minimum||n>30||!Number.isInteger(n*2)))
      return {error:'Set inhale and exhale to 0.5–30 seconds and hold and rest to 0–30. Use half-second steps.'}
     phases.forEach((key,i)=>url.searchParams.set(key,timing[i]))
    }
    const [inhale,hold,exhale,rest,defaultRounds=6]=timing
    const rounds=has('rounds')?input.rounds:defaultRounds
    if(!Number.isInteger(rounds)||rounds<1||rounds>100)return {error:'Choose 1 to 100 whole rounds.'}
    url.searchParams.set('rounds',rounds)
    for(const key of ['night','mute']){
     if(!has(key))continue
     if(typeof input[key]!=='boolean')return {error:'Use true or false for night and mute.'}
     if(input[key])url.searchParams.set(key,'1')
    }
    const secondsPerRound=inhale+hold+exhale+rest
    return {url:url.href,inhale,hold,exhale,rest,rounds,secondsPerRound,totalSeconds:secondsPerRound*rounds}
   }
  })
 }catch{
  // Browsers may expose the experimental interface but block registration.
 }
})()
