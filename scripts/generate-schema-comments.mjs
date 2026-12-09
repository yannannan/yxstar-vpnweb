import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const dictionary=JSON.parse(readFileSync(resolve(root,'sql/schema-comments.json'),'utf8'));
const marker='-- BEGIN GENERATED SCHEMA COMMENTS';
const quote=value=>"'"+value.replaceAll("'","''")+"'";
function segments(body){
  let depth=0,quoted=false,start=0;const result=[];
  for(let i=0;i<body.length;i++){
    const ch=body[i];
    if(ch==="'"){if(quoted&&body[i+1]==="'"){i++;continue;}quoted=!quoted;}
    if(!quoted){if(ch==='(')depth++;if(ch===')')depth--;if(ch===','&&depth===0){result.push(body.slice(start,i).trim());start=i+1;}}
  }
  result.push(body.slice(start).trim());return result;
}
function annotate(source,legacy=false){
  return source.replace(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)\)\s*ENGINE=InnoDB([^;]*);/g,(_all,name,body,options)=>{
    const entry=dictionary[name];if(!entry)throw Error('Missing table comment: '+name);
    const fields=segments(body).map(part=>{
      if(/^(?:CONSTRAINT|PRIMARY|UNIQUE|KEY|INDEX|FOREIGN|CHECK)\b/i.test(part))return '  '+part;
      const field=part.match(/^`?(\w+)`?\s/)?.[1];
      if(!field||!entry.columns[field])throw Error(`Missing field comment: ${name}.${field}`);
      const definition=part.replace(/\s+COMMENT\s+'(?:''|\\.|[^'])*'/gi,'');
      return '  '+definition+' COMMENT '+quote(entry.columns[field]);
    });
    options=options.replace(/\s+COMMENT\s*=\s*'(?:''|\\.|[^'])*'/gi,'');
    const legacyComment={vpn_plans:'历史独立版VPN现金订阅套餐配置；不含共享积分价格',vpn_orders:'历史独立版VPN现金套餐订单；共享模式使用002迁移'};
    return `CREATE TABLE IF NOT EXISTS ${name} (\n${fields.join(',\n')}\n) ENGINE=InnoDB${options} COMMENT=${quote(legacy&&legacyComment[name]?legacyComment[name]:entry.comment)};`;
  });
}

// Avoid routines/temp tables: only ALTER permission is required. Obtain every
// existing definition from information_schema before changing a column comment.
const targets=Object.entries(dictionary).filter(([,entry])=>entry.scope!=='legacy');
const json=JSON.stringify(dictionary,null,2);
if(json.includes("'")||json.includes('\\'))throw Error('Dictionary must not contain SQL-mode-sensitive quotes or backslashes');
let patch=`-- 本文件仅补全数据库注释，不插入、更新或删除任何业务记录。\n-- 适用：MySQL 8.0；在现有商城数据库执行，可重复执行。\n-- 保留实际字段的类型、字符集、排序规则、可空性、默认值、自增及自动更新时间。\n-- 表或兼容字段不存在时跳过；只处理本次共享账户、积分及VPN相关表。\nSET NAMES utf8mb4;\nSET @yx_comment_schema := DATABASE();\nSET @yx_old_group_concat_max_len := @@SESSION.group_concat_max_len;\nSET SESSION group_concat_max_len = 1048576;\n\n-- 中文数据字典：表用途、字段含义、单位、状态值和关联关系。\nSET @yx_schema_comments := '${json}';\n`;
for(const [name,entry] of targets){
  patch+=`\n-- ${name}：${entry.comment}\nSET @yx_comment_table := '${name}';
SET @yx_comment_text := JSON_UNQUOTE(JSON_EXTRACT(@yx_schema_comments, '$."${name}".comment'));
SELECT MAX(TABLE_COMMENT) INTO @yx_current_table_comment
FROM information_schema.TABLES WHERE TABLE_SCHEMA=@yx_comment_schema AND TABLE_NAME=@yx_comment_table AND TABLE_TYPE='BASE TABLE';
SELECT GROUP_CONCAT(
  CONCAT('MODIFY COLUMN \`', REPLACE(c.COLUMN_NAME, '\`', '\`\`'), '\` ', c.COLUMN_TYPE,
    IF(c.CHARACTER_SET_NAME IS NULL, '', CONCAT(' CHARACTER SET ', c.CHARACTER_SET_NAME, ' COLLATE ', c.COLLATION_NAME)),
    IF(COALESCE(c.GENERATION_EXPRESSION, '') <> '',
      CONCAT(' GENERATED ALWAYS AS (', c.GENERATION_EXPRESSION, ') ', IF(c.EXTRA LIKE '%STORED%', 'STORED', 'VIRTUAL'), IF(c.IS_NULLABLE='YES', ' NULL', ' NOT NULL'), IF(c.EXTRA LIKE '%INVISIBLE%', ' INVISIBLE', '')),
      CONCAT(IF(c.IS_NULLABLE='YES', ' NULL', ' NOT NULL'),
        CASE
          WHEN c.COLUMN_DEFAULT IS NULL THEN ''
          WHEN c.EXTRA LIKE '%DEFAULT_GENERATED%' THEN CONCAT(' DEFAULT ', IF(LOWER(c.COLUMN_DEFAULT) REGEXP '^current_timestamp([(][0-6][)])?$', c.COLUMN_DEFAULT, CONCAT('(', c.COLUMN_DEFAULT, ')')))
          WHEN c.DATA_TYPE='bit' THEN CONCAT(' DEFAULT ', c.COLUMN_DEFAULT)
          WHEN FIND_IN_SET('NO_BACKSLASH_ESCAPES', @@SESSION.sql_mode)>0 THEN CONCAT(' DEFAULT ', CHAR(39), REPLACE(c.COLUMN_DEFAULT, CHAR(39), CONCAT(CHAR(39), CHAR(39))), CHAR(39))
          ELSE CONCAT(' DEFAULT ', QUOTE(c.COLUMN_DEFAULT))
        END,
        IF(TRIM(REPLACE(c.EXTRA, 'DEFAULT_GENERATED', ''))='', '', CONCAT(' ', TRIM(REPLACE(c.EXTRA, 'DEFAULT_GENERATED', ''))))
      )
    ),
    ' COMMENT ', QUOTE(JSON_UNQUOTE(JSON_EXTRACT(@yx_schema_comments, CONCAT('$."${name}".columns.', JSON_QUOTE(c.COLUMN_NAME)))))
  ) ORDER BY c.ORDINAL_POSITION SEPARATOR ',\n  '
) INTO @yx_column_comment_changes
FROM information_schema.COLUMNS c
WHERE c.TABLE_SCHEMA=@yx_comment_schema AND c.TABLE_NAME=@yx_comment_table
  AND c.COLUMN_NAME IN (${Object.keys(entry.columns).map(quote).join(',')})
  AND BINARY c.COLUMN_COMMENT <> BINARY JSON_UNQUOTE(JSON_EXTRACT(@yx_schema_comments, CONCAT('$."${name}".columns.', JSON_QUOTE(c.COLUMN_NAME))));
SET @yx_comment_ddl := IF(@yx_current_table_comment IS NULL OR (@yx_column_comment_changes IS NULL AND BINARY @yx_current_table_comment=BINARY @yx_comment_text), 'SELECT 1',
  CONCAT('ALTER TABLE \`${name}\` COMMENT=', QUOTE(@yx_comment_text), IF(@yx_column_comment_changes IS NULL, '', CONCAT(',\n  ', @yx_column_comment_changes))));
PREPARE yx_comment_stmt FROM @yx_comment_ddl; EXECUTE yx_comment_stmt; DEALLOCATE PREPARE yx_comment_stmt;
`;
}
patch+=`\nSET SESSION group_concat_max_len = @yx_old_group_concat_max_len;
-- 结果应无空注释。自定义扩展字段若尚无字典条目，在此列出，便于补充。
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=@yx_comment_schema AND TABLE_NAME IN (${targets.map(([name])=>quote(name)).join(',')})
  AND COLUMN_COMMENT='' ORDER BY TABLE_NAME, ORDINAL_POSITION;
`;

for(const file of ['sql/001_init.sql','sql/002_yxshop_integration.sql']){
  let source=readFileSync(resolve(root,file),'utf8').split(marker)[0].trimEnd()+'\n';
  source=annotate(source,file.endsWith('001_init.sql'));
  if(file.endsWith('002_yxshop_integration.sql')){
    const sourceComment=dictionary.products.columns.points_channel;
    source=source.replace(/(ADD COLUMN points_channel VARCHAR\(16\) NOT NULL DEFAULT ''mall'')(?: COMMENT ''[^']*'')?/g,`$1 COMMENT ''${sourceComment}''`);
    // Orders describe transaction origin rather than the package source.
    source=source.replace(/(ALTER TABLE orders ADD COLUMN points_channel[^\n]* COMMENT '')[^']*('')/g,`$1${dictionary.orders.columns.points_channel}$2`);
    source+='\n'+marker+'\n'+patch;
  }
  writeFileSync(resolve(root,file),source);
}
writeFileSync(resolve(root,'sql/003_schema_comments.sql'),patch);
const rows=['# 共享账户、积分与VPN数据库表及字段说明','','注释来源：`sql/schema-comments.json`。新建表及已建表补注释脚本均由同一份字典生成。',''];
for(const [name,entry] of targets){rows.push(`## ${name}`, '',entry.comment,'','| 字段 | 说明 |','| --- | --- |');for(const [field,comment]of Object.entries(entry.columns))rows.push(`| \`${field}\` | ${comment} |`);rows.push('');}
writeFileSync(resolve(root,'docs/DATABASE_DICTIONARY.md'),rows.join('\n'));

const mall=process.env.YXSHOP_SOURCE_PATH||resolve(root,'../yxshop/yxshopdev');
if(existsSync(resolve(mall,'sql'))){
  writeFileSync(resolve(mall,'sql/19_vpn_shared_accounts_points_20261209.sql'),readFileSync(resolve(root,'sql/002_yxshop_integration.sql')));
  writeFileSync(resolve(mall,'sql/20_vpn_shared_schema_comments_20261209.sql'),patch);
  writeFileSync(resolve(mall,'docs/VPN共享数据库表字段说明.md'),rows.join('\n'));
}
console.log(`已生成：${targets.length}张共享/专属表、${targets.reduce((n,[,entry])=>n+Object.keys(entry.columns).length,0)}个字段的注释；历史独立版另外补全。`);
