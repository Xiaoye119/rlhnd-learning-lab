export type Visual='align'|'filter'|'group'|'timeline'|'handoff'|'version'|'queue'|'branch'|'feedback'|'transform'|'sample'|'sequence';
export type Item={title:string;kicker:string;caption:string;visual:Visual;labels:[string,string,string];before:string;after:string};
export type Spec={id:string;title:string;subtitle:string;note:string;layout:'cards'|'rows'|'flow';theme:'light'|'dark';fps:number;cycleSeconds:number;durationSeconds:number;phases:[string,string,string];items:Item[];sources:{title:string;url:string}[]};
