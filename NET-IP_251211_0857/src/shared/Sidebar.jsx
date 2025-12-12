import { NavLink } from "react-router-dom";
import "../styles/sidebar.css";

function Icon({ children }) {
  return <span className="sidebar__icon">{children}</span>;
}

export default function Sidebar(){
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__brandMark">N</div>
        <div className="sidebar__brandText">NET-IP</div>
      </div>

      <div className="sidebar__group">
        <div className="sidebar__groupTitle">현황관리</div>
        <div className="sidebar__items">
          <NavLink to="/status/network" className={({isActive}) => "sidebar__item" + (isActive ? " is-active" : "")}>
            <Icon>🌐</Icon>
            <span>네트워크</span>
          </NavLink>
          <NavLink to="/status/server" className={({isActive}) => "sidebar__item" + (isActive ? " is-active" : "")}>
            <Icon>🗄</Icon>
            <span>서버</span>
          </NavLink>
        </div>
      </div>

      <div className="sidebar__group">
        <div className="sidebar__groupTitle">모니터링</div>
        <div className="sidebar__items">
          <NavLink to="/monitoring" className={({isActive}) => "sidebar__item" + (isActive ? " is-active" : "")}>
            <Icon>📈</Icon>
            <span>모니터링</span>
          </NavLink>
        </div>
      </div>

      <div className="sidebar__footer">
        <div className="sidebar__avatar">👤</div>
        <div className="sidebar__userName">업무자동화팀 홍길동</div>
      </div>
    </aside>
  );
}
