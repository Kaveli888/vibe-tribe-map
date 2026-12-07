const fields=[
  ['audience','Who is it for?',600],['problem','What problem does it solve?',600],
  ['price','Price and billing terms',160],['location','Business location',160],['contact','Public contact details',300]
];
const units={users:'users',sales:'sales',subscribers:'subscribers'};
export function businessEditor(container) {
  const inputs={};
  function field(key,title,control) {
    const label=document.createElement('label');
    label.append(title,control);
    container.append(label);
    inputs[key]=control;
    return control;
  }
  for(const [key,title,limit] of fields)field(key,title,document.createElement('input')).maxLength=limit;
  const kind=field('kind','Count type',document.createElement('select'));
  kind.add(new Option('Choose a measure',''));
  for(const [value,label] of Object.entries(units))kind.add(new Option(label,value));
  const count=field('count','Count',document.createElement('input'));
  count.type='number';count.min=0;count.step=1;
  field('asOf','Count as of',document.createElement('input')).type='date';
  return {
    fill(data={}) {
      for(const [key,input] of Object.entries(inputs))input.value=data[key]??data.metric?.[key]??'';
    },
    read() {
      const result={};
      for(const [key] of fields)if(inputs[key].value.trim())result[key]=inputs[key].value.trim();
      if(kind.value||count.value||inputs.asOf.value){
        if(!kind.value||count.value===''||!inputs.asOf.value)
          throw new Error('Include a count type, count and date together.');
        result.metric={kind:kind.value,count:count.valueAsNumber,asOf:inputs.asOf.value};
      }
      return result;
    }
  };
}
export function businessSummary(data={}) {
  const list=document.createElement('dl');
  function add(label,value){
    if(!value)return;
    const term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=label;detail.textContent=value;list.append(term,detail);
  }
  for(const [key,label] of fields)add(label,data[key]);
  if(data.metric){
    const {kind,count,asOf}=data.metric;
    add('Reported count',count.toLocaleString()+' '+units[kind]+' as of '+asOf);
  }
  list.hidden=!list.children.length;list.className='business-summary';
  return list;
}
