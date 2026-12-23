import { useEffect, useMemo, useReducer, useState } from 'react'
import { Link, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, ChevronDown, CloudSun, Compass, Copy, Globe2, MapPin, Plane, Plus, Search, Trash2, Wallet } from 'lucide-react'
import { loadCountries, countryName, getCountry } from './api/countries'
import { loadTrip } from './api/services'
import { dayScore, weatherLabel } from './lib/weekend'
import { buildGraph, shortestPath } from './lib/borders'
import { currencyOf, encodeTrip, getHomeHolidays, holidaysInTrip, routeLabel, toKzt, tripDates, tripBudget, tripsReducer, initialTrips } from './lib/trip'

const STORE = 'triply-trips-v1'
const today = new Date().toISOString().slice(0, 10)
const addDays = (date, n) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10) }
function useTrips() {
  const [state, dispatch] = useReducer(tripsReducer, null, () => {
    try { return JSON.parse(localStorage.getItem(STORE)) || initialTrips() } catch { return initialTrips() }
  })
  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(state)) } catch {} }, [state])
  return [state.trips, dispatch]
}
function Header() { return <header className="header"><Link to="/" className="brand"><span className="brand-icon"><Compass size={20}/></span> triply<span className="brand-dot">.</span></Link><nav><Link to="/">Новая поездка</Link><Link to="/trips">Мои поездки</Link></nav><span className="header-tag">Путешествуй с умом</span></header> }
function Layout({ children }) { return <div className="app-shell"><Header/>{children}<footer>© 2026 Triply <span>Планируй впечатления, а не вкладки браузера.</span></footer></div> }
function Home({ countries, trips, dispatch }) {
  const [query,setQuery]=useState('Италия')
  const [countryCode,setCountryCode]=useState('ITA')
  const [start,setStart]=useState(addDays(today,14))
  const [end,setEnd]=useState(addDays(today,20))
  const [daily,setDaily]=useState('80')
  const [open,setOpen]=useState(false)
  const navigate=useNavigate()
  const filtered=useMemo(()=>countries.filter(c=>countryName(c).toLowerCase().includes(query.toLowerCase()) || c.cca3.toLowerCase().includes(query.toLowerCase())).slice(0,7),[countries,query])
  const selected=getCountry(countries,countryCode)
  const dates=tripDates(start,end)
  function create(e) {
    e.preventDefault()
    if (!dates?.length || !selected || Number(daily)<0 || !Number.isFinite(Number(daily))) return
    const trip={id:crypto.randomUUID(),country:countryCode,start,end,daily:Number(daily)}
    dispatch({type:'ADD',trip})
    navigate(`/trip${encodeTrip(trip)}`)
  }
  return <main className="main">
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span/> YOUR NEXT ADVENTURE STARTS HERE</div><h1>Мир ближе,<br/><em>чем кажется.</em></h1><p>Собери всё важное о поездке в одном месте: маршрут, погода, праздники и бюджет.</p><div className="hero-stats"><div><strong>5</strong><span>источников данных</span></div><div><strong>1</strong><span>страница поездки</span></div><div><strong>0</strong><span>лишних вкладок</span></div></div></div><div className="hero-art"><div className="sun"></div><div className="art-card"><span className="art-kicker">EXPLORE MORE</span><div className="art-globe">✈</div><strong>La dolce vita</strong><small>Italy is calling</small></div><div className="art-stamp">TRAVEL<br/>LIGHT</div><div className="art-line"></div></div></section>
    <section className="form-wrap"><div className="section-heading"><div><span className="eyebrow muted">LET'S PLAN</span><h2>Куда отправимся?</h2></div><span className="step-pill">01 / 03</span></div>
      <form className="trip-form" onSubmit={create}>
        <div className="field country-field"><label><Globe2 size={15}/> Направление</label><button type="button" className="country-select" onClick={()=>setOpen(!open)}><span className="flag">{selected?.cca2 ? <img src={`https://flagcdn.com/w80/${selected.cca2.toLowerCase()}.png`}/> : '🌍'}</span><span>{selected?countryName(selected):'Выберите страну'}</span><ChevronDown size={17}/></button>
          {open&&<div className="country-menu"><div className="searchbox"><Search size={15}/><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти страну..."/></div>{filtered.map(c=><button type="button" key={c.cca3} onClick={()=>{setCountryCode(c.cca3);setQuery(countryName(c));setOpen(false)}}><img src={`https://flagcdn.com/w40/${c.cca2.toLowerCase()}.png`}/>{countryName(c)}</button>)}</div>}
        </div>
        <div className="field"><label><CalendarDays size={15}/> Начало поездки</label><input type="date" value={start} min={today} onChange={e=>setStart(e.target.value)}/></div>
        <div className="field"><label><CalendarDays size={15}/> Конец поездки</label><input type="date" value={end} min={start} onChange={e=>setEnd(e.target.value)}/></div>
        <div className="field"><label><Wallet size={15}/> Бюджет в день</label><div className="money-input"><input type="number" min="0" step="1" value={daily} onChange={e=>setDaily(e.target.value)}/><span>{currencyOf(selected)||'EUR'}</span></div></div>
        <div className="form-bottom">{!dates?.length&&<span className="error">{dates===null?'Проверьте даты: поездка должна длиться от 1 до 30 дней.':'Дата окончания раньше начала.'}</span>}<button className="primary-btn" disabled={!dates?.length} type="submit">Создать поездку <ArrowRight size={17}/></button></div>
      </form>
    </section>
    {trips.length>0&&<section className="recent"><div className="section-heading"><div><span className="eyebrow muted">PICK UP WHERE YOU LEFT OFF</span><h2>Недавние поездки</h2></div><Link to="/trips" className="text-link">Все поездки <ArrowRight size={15}/></Link></div><div className="mini-trips">{trips.slice(0,3).map(t=><Link key={t.id} to={`/trip${encodeTrip(t)}`} className="mini-trip"><span>✦</span><div><b>{countryName(getCountry(countries,t.country))}</b><small>{t.start} — {t.end}</small></div><ArrowRight size={16}/></Link>)}</div></section>}
  </main>
}
function Metric({icon,title,children}) { return <div className="metric"><div className="metric-icon">{icon}</div><div><span>{title}</span><strong>{children}</strong></div></div> }
function TripPage({countries,trips,dispatch}) {
  const [params]=useSearchParams()
  const code=params.get('c')
  const start=params.get('s'),end=params.get('e'),daily=Number(params.get('d')||0)
  const country=getCountry(countries,code)
  const dates=tripDates(start,end)
  const [data,setData]=useState(null),[loading,setLoading]=useState(true),[shareMsg,setShareMsg]=useState('')
  useEffect(()=>{
    let alive=true
    if(!country||!dates?.length){setLoading(false);return}
    setLoading(true);setData(null)
    loadTrip(country,dates).then(x=>{if(alive)setData(x)}).catch(()=>{}).finally(()=>{if(alive)setLoading(false)})
    return()=>{alive=false}
  },[code,start,end,countries.length])
  if(!country||!dates?.length) return <main className="main"><div className="empty-state"><h2>Поездка не найдена</h2><Link className="primary-btn" to="/">Создать поездку</Link></div></main>
  const capital=data?.capital?.status==='fulfilled'?data.capital.value:null
  const forecast=data?.forecast?.status==='fulfilled'?data.forecast.value:null
  const rates=data?.rates?.status==='fulfilled'?data.rates.value?.kzt:null
  const destinationHolidays=data?.holidays?.status==='fulfilled'?holidaysInTrip(data.holidays.value,dates):[]
  const homeHolidays=data?.homeHolidays?.status==='fulfilled'?getHomeHolidays(data.homeHolidays.value,dates):[]
  const budget=rates?tripBudget({dailyLocal:daily,days:dates.length,code:currencyOf(country),rates}):null
  const graph=buildGraph(countries)
  const path=shortestPath(graph,'KAZ',country.cca3)
  const weather=dates.map((date,i)=>{
    const idx=forecast?.daily?.time?.indexOf(date)??-1
    return {date,idx,temp:idx>=0?forecast.daily.temperature_2m_max[idx]:null,rain:idx>=0?forecast.daily.precipitation_probability_max[idx]:null,sun:idx>=0?forecast.daily.sunshine_duration[idx]/3600:null,wind:idx>=0?forecast.daily.wind_speed_10m_max[idx]:null}
  })
  async function share(){try{await navigator.clipboard.writeText(location.href);setShareMsg('Ссылка скопирована')}catch{setShareMsg('Скопируйте ссылку из адресной строки')}}
  return <main className="main trip-page">
    <div className="back-row"><Link to="/">← Новая поездка</Link><button className="outline-btn" onClick={share}><Copy size={15}/> Поделиться</button></div>{shareMsg&&<div className="toast">{shareMsg}</div>}
    <section className="destination-hero"><div className="destination-photo"><div className="photo-overlay"></div><div className="destination-label"><span className="flag large"><img src={`https://flagcdn.com/w80/${country.cca2.toLowerCase()}.png`}/></span><div><span className="eyebrow">YOUR DESTINATION</span><h1>{countryName(country)}</h1><p><MapPin size={14}/>{capital?.name||country.capital?.[0]||'Столица загружается'}</p></div></div><span className="photo-caption">LA DOLCE VITA · ITALIA</span></div><div className="destination-aside"><span className="eyebrow muted">YOUR TRIP OVERVIEW</span><div className="overview-date"><CalendarDays size={18}/><div><b>{start}</b><span>до</span><b>{end}</b></div></div><div className="overview-days"><strong>{dates.length}</strong><span>дней<br/>путешествия</span></div><div className="aside-note">Всё готово к твоему следующему приключению.</div></div></section>
    <section className="metrics-grid"><Metric icon={<Plane/>} title="Маршрут из Казахстана">{loading?'Загрузка...':routeLabel(path)}</Metric><Metric icon={<Wallet/>} title="Общий бюджет">{budget?`${budget.totalKzt.toLocaleString('ru-RU')} ₸`:'Нет курса'}</Metric><Metric icon={<CloudSun/>} title="Погода в столице">{loading?'Загрузка...':capital?capital.name:'Недоступна'}</Metric><Metric icon={<CalendarDays/>} title="Валюта">{currencyOf(country)||'Не указана'}</Metric></section>
    <div className="content-grid">
      <section className="panel weather-panel"><div className="panel-head"><div><span className="eyebrow muted">DAY BY DAY</span><h2>Погода в поездке</h2></div><CloudSun size={22}/></div>{loading?<div className="loading">Загружаем прогноз...</div>:!forecast?<div className="notice">Прогноз временно недоступен. Остальные данные продолжают работать.</div>:<div className="weather-list">{weather.map(w=><div className="weather-row" key={w.date}><div className="weather-date"><b>{new Date(`${w.date}T00:00:00Z`).toLocaleDateString('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'})}</b><small>{new Date(`${w.date}T00:00:00Z`).toLocaleDateString('ru-RU',{weekday:'long',timeZone:'UTC'})}</small></div>{w.idx>=0?<><div className="weather-symbol">{w.rain>=50?'🌧️':w.temp>=24?'☀️':'⛅'}</div><div className="weather-temp">{Math.round(w.temp)}°</div><div className="weather-description"><b>{weatherLabel(dayScore({temperature:w.temp,precipitation:w.rain,sunshine:w.sun,wind:w.wind}))}</b><small>Осадки {w.rain}% · ветер {Math.round(w.wind)} км/ч</small></div><div className="score">{dayScore({temperature:w.temp,precipitation:w.rain,sunshine:w.sun,wind:w.wind})}<small>/100</small></div></>:<div className="forecast-missing">Прогноза пока нет</div>}</div>)}</div>}</section>
      <div className="side-column"><section className="panel"><div className="panel-head"><div><span className="eyebrow muted">DON'T MISS</span><h2>Праздники Италии</h2></div><CalendarDays size={20}/></div>{loading?<div className="loading">Загрузка...</div>:data?.holidays?.status==='fulfilled'?(destinationHolidays.length?destinationHolidays.map(h=><div className="holiday" key={h.date}><span>✦</span><div><b>{h.name}</b><small>{h.date}</small></div></div>):<p className="muted-text">На выбранные даты праздников не найдено.</p>):<div className="notice">Сервис праздников недоступен: {data?.holidays?.reason?.message||'ошибка запроса'}.</div>}</section>
      <section className="panel home-holidays"><div className="panel-head"><div><span className="eyebrow muted">BACK HOME</span><h2>Что пропустишь дома</h2></div><span className="kaz-flag">🇰🇿</span></div>{loading?<div className="loading">Загрузка...</div>:data?.homeHolidays?.status==='fulfilled'?(homeHolidays.length?homeHolidays.map(h=><div className="holiday" key={h.date}><span>⌂</span><div><b>{h.name}</b><small>{h.date}</small></div></div>):<p className="muted-text">Праздники Казахстана на эти даты не найдены.</p>):<div className="notice">Не удалось загрузить праздники Казахстана.</div>}</section>
      <section className="panel budget-panel"><div className="panel-head"><div><span className="eyebrow muted">MONEY MATTERS</span><h2>Бюджет поездки</h2></div><Wallet size={20}/></div><div className="budget-number">{budget?`${budget.totalKzt.toLocaleString('ru-RU')} ₸`:'—'}</div><p>{daily} {currencyOf(country)} × {dates.length} дней</p>{!budget&&<div className="notice">Курс валют недоступен — бюджет в тенге не рассчитан.</div>}</section></div>
    </div>
    <section className="panel route-panel"><div className="panel-head"><div><span className="eyebrow muted">GETTING THERE</span><h2>Путь из Казахстана</h2></div><Globe2 size={22}/></div><p className="route-summary">{routeLabel(path)}</p>{path?<div className="route-chain">{path.map((p,i)=><span key={p}>{p}{i<path.length-1&&<ArrowRight size={15}/>}</span>)}</div>:<p className="muted-text">Сухопутный маршрут не найден — возможно, понадобится самолёт.</p>}</section>
    <div className="trip-actions"><Link className="primary-btn" to="/trips">Мои поездки <ArrowRight size={16}/></Link><Link className="text-link" to="/">Спланировать ещё одну</Link></div>
  </main>
}
function Trips({countries,trips,dispatch}) {
  return <main className="main trips-page"><div className="page-intro"><span className="eyebrow muted">YOUR COLLECTION</span><h1>Мои поездки<span className="brand-dot">.</span></h1><p>Все планы и маршруты — в одном месте.</p></div>{!trips.length?<div className="empty-state"><div className="empty-icon">✈</div><h2>Пока нет поездок</h2><p>Самое время выбрать направление.</p><Link className="primary-btn" to="/">Создать поездку <ArrowRight size={16}/></Link></div>:<div className="trip-cards">{trips.map(t=>{const c=getCountry(countries,t.country);return <article className="saved-card" key={t.id}><div className="saved-flag">{c?.cca2&&<img src={`https://flagcdn.com/w160/${c.cca2.toLowerCase()}.png`}/>}</div><div className="saved-info"><span className="eyebrow muted">{t.start} — {t.end}</span><h2>{countryName(c)||t.country}</h2><p>{t.daily} {currencyOf(c)||''} в день</p><div className="saved-actions"><Link to={`/trip${encodeTrip(t)}`} className="text-link">Открыть поездку <ArrowRight size={15}/></Link><button className="delete-btn" onClick={()=>dispatch({type:'REMOVE',id:t.id})}><Trash2 size={15}/> Удалить</button></div></div></article>})}</div>}<div className="center-action"><Link to="/" className="outline-btn"><Plus size={16}/> Новая поездка</Link></div></main>
}
export default function App(){
  const [countries,setCountries]=useState([])
  const [error,setError]=useState('')
  const [trips,dispatch]=useTrips()
  useEffect(()=>{loadCountries().then(setCountries).catch(()=>setError('Не удалось загрузить список стран. Проверьте подключение к интернету.'))},[])
  return <Layout>{error?<main className="main"><div className="notice">{error}</div></main>:<Routes><Route path="/" element={<Home countries={countries} trips={trips} dispatch={dispatch}/>}/><Route path="/trip" element={<TripPage countries={countries} trips={trips} dispatch={dispatch}/>}/><Route path="/trips" element={<Trips countries={countries} trips={trips} dispatch={dispatch}/>}/><Route path="*" element={<main className="main empty-state"><h1>404</h1><p>Такой страницы нет.</p><Link to="/" className="primary-btn">На главную</Link></main>}/></Routes>}</Layout>
}