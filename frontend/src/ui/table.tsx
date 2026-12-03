import React,{useMemo,useState} from 'react';
import {t} from '../i18n';
import {Button,Empty} from './primitives';
import {ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,SortIcon} from './icons';
type Node=React.ReactNode;
export type Column<T>={title?:Node;dataIndex?:keyof T|string;render?:(value:any,row:T,index:number)=>Node;key?:string;width?:number|string;align?:'left'|'right'|'center';sorter?:boolean|((a:T,b:T)=>number);ellipsis?:boolean};
type Sort={col:number;dir:1|-1}|null;

const MONO=/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$|^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$|^[0-9a-f:]+:[0-9a-f:]*(\/\d{1,3})?$|^0x[0-9a-f]+$/i;
function cellClass(value:unknown,rendered:boolean){
 if(value===null||value===undefined||value==='')return rendered?undefined:'is-empty';
 if(rendered)return undefined;
 if(typeof value==='number')return 'is-num';
 if(typeof value==='string'&&value.length<48&&MONO.test(value))return 'is-mono';
 return undefined;
}
function compare(a:unknown,b:unknown){
 if(a===b)return 0;if(a===null||a===undefined||a==='')return 1;if(b===null||b===undefined||b==='')return -1;
 if(typeof a==='number'&&typeof b==='number')return a-b;
 if(typeof a==='boolean'&&typeof b==='boolean')return a===b?0:a?-1:1;
 return String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'});
}
const read=(row:any,key:any)=>key===undefined?undefined:row?.[key];

export function Table<T>({rowKey,dataSource=[],columns,loading,pagination,scroll,emptyText}:{rowKey:keyof T|string|((row:T)=>React.Key);dataSource?:T[];columns:Column<T>[];loading?:boolean;pagination?:false|{pageSize?:number};scroll?:{x?:number|string;y?:number|string};size?:string;emptyText?:Node}){
 const [page,setPage]=useState(0);const [sort,setSort]=useState<Sort>(null);
 const sorted=useMemo(()=>{
  if(!sort)return dataSource;const c=columns[sort.col];if(!c)return dataSource;
  const fn=typeof c.sorter==='function'?c.sorter:(a:T,b:T)=>compare(read(a,c.dataIndex),read(b,c.dataIndex));
  return [...dataSource].sort((a,b)=>fn(a,b)*sort.dir);
 },[dataSource,sort,columns]);
 const size=typeof pagination==='object'?pagination.pageSize??25:25;
 const pages=Math.max(1,Math.ceil(sorted.length/size));const current=Math.min(page,pages-1);
 const rows=pagination===false?sorted:sorted.slice(current*size,(current+1)*size);
 const sortable=(c:Column<T>)=>c.sorter!==false&&(typeof c.sorter==='function'||(c.dataIndex!==undefined&&c.sorter!==undefined)||(c.dataIndex!==undefined&&!c.render));
 const toggle=(i:number)=>setSort(s=>!s||s.col!==i?{col:i,dir:1}:s.dir===1?{col:i,dir:-1}:null);
 const keyOf=(row:T,i:number)=>typeof rowKey==='function'?rowKey(row):String(read(row,rowKey)??i);
 return <div className="zr-table-wrap" aria-busy={loading||undefined}>
  {loading&&<div className="zr-progress-bar" role="progressbar" aria-label={t('Загрузка таблицы')}/>}
  <div className="zr-table-scroll" style={scroll?.y?{maxHeight:scroll.y}:undefined}>
   <table className="zr-table" style={{minWidth:typeof scroll?.x==='number'?scroll.x:undefined}}>
    <thead><tr>{columns.map((c,i)=>{
     const can=sortable(c);const state=sort?.col===i?(sort.dir===1?'ascending':'descending'):undefined;
     return <th key={c.key??i} scope="col" style={{width:c.width,textAlign:c.align}} className={can?'is-sortable':undefined} aria-sort={can?state??'none':undefined} onClick={can?()=>toggle(i):undefined}>
      {can?<span className="zr-th-sort">{c.title}<SortIcon size={11}/></span>:c.title}
     </th>})}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={keyOf(row,i)}>{columns.map((c,j)=>{
     const v=read(row,c.dataIndex);
     const out=c.render?c.render(v,row,i):v===null||v===undefined||v===''?'—':typeof v==='boolean'?(v?t('Да'):t('Нет')):String(v);
     return <td key={j} className={cellClass(v,!!c.render)} style={{textAlign:c.align}}>{out}</td>})}</tr>)}</tbody>
   </table>
   {!loading&&!rows.length&&<Empty>{emptyText}</Empty>}
  </div>
  {pagination!==false&&sorted.length>size&&<div className="zr-table-foot">
   <span className="zr-table-foot__count">{t('{0}–{1} из {2}',current*size+1,Math.min((current+1)*size,sorted.length),sorted.length)}</span>
   <Button size="small" ghost icon={<ChevronsLeft/>} aria-label={t('Первая страница')} disabled={!current} onClick={()=>setPage(0)}/>
   <Button size="small" ghost icon={<ChevronLeft/>} aria-label={t('Назад')} disabled={!current} onClick={()=>setPage(current-1)}/>
   <span className="zr-table-foot__pages">{current+1} / {pages}</span>
   <Button size="small" ghost icon={<ChevronRight/>} aria-label={t('Далее')} disabled={current+1>=pages} onClick={()=>setPage(current+1)}/>
   <Button size="small" ghost icon={<ChevronsRight/>} aria-label={t('Последняя страница')} disabled={current+1>=pages} onClick={()=>setPage(pages-1)}/>
  </div>}
 </div>
}
