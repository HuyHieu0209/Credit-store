import { useState } from 'react'
import { formatNumber, formatVND } from '../../data/mockData.js'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import './AdminViews.css'

const blank = { name:'', target_audience:'', credits:'1000', price_vnd:'180000', is_popular:false, is_active:true, features:[] }
export function AdminPackagesView({ packages, onSavePackage, onToggleActive }) {
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const open = (pkg) => { setError(''); setEditing(pkg || {}); setForm(pkg ? {...pkg, credits:String(pkg.credits), price_vnd:String(pkg.price_vnd), features:pkg.features || []} : {...blank}); }
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError('')
    const result = await onSavePackage({...form, credits:Number(form.credits), price_vnd:Number(form.price_vnd), features:(form.featureText ?? form.features.join('\n')).split('\n').map((x)=>x.trim()).filter(Boolean)}, editing?.id)
    setSaving(false); if (result?.error) { setError(result.error); return } setEditing(null)
  }
  return <div className="admin-view-stack"><section className="admin-panel"><header><div><h2>Danh sách gói credit</h2><p>Tạo gói mới, chỉnh sửa giá và quyền lợi hoặc bật/tắt mở bán.</p></div><button type="button" className="admin-primary" onClick={()=>open(null)}>＋ Thêm gói mới</button></header>
    <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Tên gói</th><th>Credit</th><th>Giá bán</th><th>Đơn giá / credit</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{packages.map((pkg)=><tr key={pkg.id}><td><b>{pkg.name} {pkg.is_popular && <em>Nổi bật</em>}</b><small>{pkg.target_audience}</small></td><td>{formatNumber(pkg.credits)}</td><td>{formatVND(pkg.price_vnd)}</td><td>{formatNumber(Math.round(pkg.price_vnd/pkg.credits))}₫</td><td><StatusBadge status={pkg.is_active?'active':'inactive'}/></td><td className="admin-actions"><button type="button" onClick={()=>onToggleActive(pkg.id)}>{pkg.is_active?'Tạm ẩn':'Mở bán'}</button><button type="button" onClick={()=>open(pkg)}>Sửa</button></td></tr>)}</tbody></table>{packages.length===0 && <div className="admin-empty">Chưa có gói credit.</div>}</div>
  </section>{editing && <div className="admin-modal-backdrop"><form className="admin-modal" onSubmit={submit}><header><h2>{editing.id?'Chỉnh sửa gói':'Thêm gói credit'}</h2><button type="button" onClick={()=>setEditing(null)}>×</button></header>{error&&<p className="admin-form-error">{error}</p>}<label>Tên gói<input required maxLength={120} value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label><label>Mô tả đối tượng sử dụng<input value={form.target_audience} onChange={(e)=>setForm({...form,target_audience:e.target.value})}/></label><div className="admin-form-grid"><label>Số credit<input type="number" min="1" required value={form.credits} onChange={(e)=>setForm({...form,credits:e.target.value})}/></label><label>Giá (VND)<input type="number" min="1000" step="1000" required value={form.price_vnd} onChange={(e)=>setForm({...form,price_vnd:e.target.value})}/></label></div><label>Quyền lợi (mỗi dòng một ý)<textarea rows="4" value={form.featureText ?? form.features.join('\n')} onChange={(e)=>setForm({...form,featureText:e.target.value})}/></label><div className="admin-checks"><label><input type="checkbox" checked={form.is_active} onChange={(e)=>setForm({...form,is_active:e.target.checked})}/> Mở bán</label><label><input type="checkbox" checked={form.is_popular} onChange={(e)=>setForm({...form,is_popular:e.target.checked})}/> Gói nổi bật</label></div><footer><button type="button" onClick={()=>setEditing(null)}>Hủy</button><button className="admin-primary" disabled={saving}>{saving?'Đang lưu…':'Lưu gói'}</button></footer></form></div>}</div>
}
