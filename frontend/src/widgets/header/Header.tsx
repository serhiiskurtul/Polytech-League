import { Link } from "react-router-dom";
import styles from './Header.module.css';
import { Logo } from "@/shared/ui";
import { useAuth } from '@/entities/session';
import { useState, useEffect, useRef } from "react";

import { useNotifications } from '@/entities/notification';
import { useChat } from '@/entities/chat';
import { getPhotoUrl } from "@/shared/utils/photo.utils";

export default function Header() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === 1 || user?.role === '1' || user?.role === 'Admin';
  const { unreadCount } = useNotifications();
  const { unreadTotal } = useChat();

  const totalUnread = (unreadCount || 0) + (unreadTotal || 0);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const initials = user ? `${user.firstName[0] || ''}${user.lastName[0] || ''}`.toUpperCase() : '';

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
    if (!isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
    document.body.style.overflow = 'unset';
  };

  const menuRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        burgerRef.current &&
        !burgerRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [isMenuOpen]);

  return (

    <header className={`${styles.header} ${isMenuOpen ? styles.menuOpen : ''}`}>
      <div className={styles.container}>
        <div className={styles.logoContainer}>
          <Logo />
          <Link to="/" className={styles.logoLink} onClick={closeMenu}>
            <span className={styles.logoText}>Polytech League</span>
          </Link>
        </div>

        <nav ref={menuRef} className={`${styles.navPrimary} ${isMenuOpen ? styles.navActive : ''}`}>
          <ul className={styles.navList}>
            <li>
              <Link to="/calendar" className={styles.navLink} onClick={closeMenu}>
                <i className={`fas fa-calendar-alt ${styles.navIcon}`}></i>
                <span>Календар</span>
              </Link>
            </li>
            <li>
              <Link to="/tournaments" className={styles.navLink} onClick={closeMenu}>
                <i className={`fas fa-trophy ${styles.navIcon}`}></i>
                <span>Змагання</span>
              </Link>
            </li>
            <li>
              <Link to="/hall-of-fame" className={styles.navLink} onClick={closeMenu}>
                <i className={`fas fa-crown ${styles.navIcon}`}></i>
                <span>Зала слави</span>
              </Link>
            </li>
            <li className={styles.dropdown}>
              <button className={styles.navLink} onClick={(e) => e.preventDefault()}>
                <i className={`fas fa-chart-line ${styles.navIcon}`}></i>
                <span>Рейтинги</span>
                <i className={`fas fa-chevron-down ${styles.dropdownIcon}`}></i>
              </button>
              <ul className={styles.dropdownMenu}>
                <li>
                  <Link to="/ratings" onClick={closeMenu}>
                    <i className="fas fa-user-friends"></i>
                    Рейтинги гравців
                  </Link>
                </li>
                <li>
                  <Link to="/group-ratings" onClick={closeMenu}>
                    <i className="fas fa-users"></i>
                    Рейтинги груп
                  </Link>
                </li>
                <li>
                  <Link to="/regional-ratings" onClick={closeMenu}>
                    <i className="fas fa-map-marked-alt"></i>
                    Обласний залік
                  </Link>
                </li>
                <li>
                  <Link to="/national-ratings" onClick={closeMenu}>
                    <i className="fas fa-university"></i>
                    Всеукраїнський залік
                  </Link>
                </li>
              </ul>
            </li>
            {isAdmin && (
              <>
                <li className={styles.adminDivider}></li>
                <li className={`${styles.dropdown} ${styles.adminDropdown}`}>
                  <button className={`${styles.navLink} ${styles.adminLink}`} onClick={(e) => e.preventDefault()}>
                    <i className={`fas fa-user-cog ${styles.navIcon}`}></i>
                    <span>Панель адміна</span>
                    <i className={`fas fa-chevron-down ${styles.dropdownIcon}`}></i>
                  </button>
                  <ul className={styles.dropdownMenu}>
                    <li>
                      <Link to="/admin/merges" className={styles.adminDropdownLink} onClick={closeMenu}>
                        <i className="fas fa-code-merge"></i>
                        <span>Запити</span>
                      </Link>
                    </li>
                    <li>
                      <Link to="/admin/users" className={styles.adminDropdownLink} onClick={closeMenu}>
                        <i className="fas fa-user-shield"></i>
                        <span>Користувачі</span>
                      </Link>
                    </li>
                    <li>
                      <Link to="/admin/analytics" className={styles.adminDropdownLink} onClick={closeMenu}>
                        <i className="fas fa-chart-bar"></i>
                        <span>Аналітика</span>
                      </Link>
                    </li>
                    <li>
                      <Link to="/admin/feedback" className={styles.adminDropdownLink} onClick={closeMenu}>
                        <i className="fas fa-comment-alt"></i>
                        <span>Відгуки</span>
                      </Link>
                    </li>
                  </ul>
                </li>
              </>
            )}
          </ul>
        </nav>

        <div className={styles.userActions}>
          <Link to="/notifications" className={styles.notificationBtn} onClick={closeMenu}>
            <i className="fas fa-bell"></i>
            {totalUnread > 0 && (
              <span className={styles.notificationBadge}>{totalUnread}</span>
            )}
          </Link>

          {isAuthenticated && user ? (
            <Link to="/profile" className={styles.userProfileLink} onClick={closeMenu}>
              <div className={styles.userProfile}>
                <div className={styles.userAvatar}>
                  {/* getPhotoUrl повертає null і для заглушки /images/placeholders/user.png — тоді показуємо ініціали */}
                  {getPhotoUrl(user.photoUrl) ? (
                    <img
                      src={getPhotoUrl(user.photoUrl)!}
                      alt={`${user.firstName} ${user.lastName}`} 
                      className={styles.avatarImg}
                    />
                  ) : (
                    initials || <i className="fas fa-user"></i>
                  )}
                </div>
                <span className={styles.userName}>{user.firstName} {user.lastName[0]}.</span>
              </div>
            </Link>
          ) : (
            <Link to="/login" className={styles.loginBtn} onClick={closeMenu}>
              <i className="fas fa-sign-in-alt"></i>
              <span>Увійти</span>
            </Link>
          )}

          <button 
            ref={burgerRef}
            className={`${styles.burgerBtn} ${isMenuOpen ? styles.burgerActive : ''}`} 
            onClick={toggleMenu}
            aria-label="Toggle menu"
          >
            <div className={styles.burgerIcon}>
              <span className={styles.burgerLine}></span>
              <span className={styles.burgerLine}></span>
              <span className={styles.burgerLine}></span>
            </div>
            <span className={styles.burgerText}>Меню</span>
          </button>
        </div>
      </div>
      {isMenuOpen && <div className={styles.overlay} onClick={closeMenu}></div>}
    </header>
  );
}
