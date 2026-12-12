include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-lan-wake
PKG_VERSION:=1.2.0
PKG_RELEASE:=10

LUCI_TITLE:=Wake-on-LAN
LUCI_DESCRIPTION:=Wake-on-LAN with a scheduled wake task center for iStoreOS / OpenWrt
LUCI_DEPENDS:=+luci-base +rpcd +etherwake
LUCI_PKGARCH:=all
LUCI_URL:=https://github.com/3055909481/LAN-Wake
LUCI_MAINTAINER:=chenyu <admin@chenyu.cc>

PKG_LICENSE:=GPL-3.0

define Package/$(PKG_NAME)/postinst
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] || {
	chmod 755 /usr/libexec/lan-wake-update-mac-vendors.sh 2>/dev/null
	chmod 755 /usr/libexec/rpcd/lan-wake 2>/dev/null
	chmod 755 /usr/libexec/lan-wake-scheduler 2>/dev/null
	chmod 755 /usr/libexec/lan-wake-online 2>/dev/null
	chmod 755 /etc/uci-defaults/90_luci-app-lan-wake 2>/dev/null
	chmod 755 /etc/uci-defaults/91_lan_wake_schedule_migrate 2>/dev/null
	[ -x /etc/uci-defaults/90_luci-app-lan-wake ] && /etc/uci-defaults/90_luci-app-lan-wake
	[ -x /etc/uci-defaults/91_lan_wake_schedule_migrate ] && /etc/uci-defaults/91_lan_wake_schedule_migrate
	rm -f /tmp/luci-indexcache 2>/dev/null || true
	/etc/init.d/rpcd restart >/dev/null 2>&1 || true
	/etc/init.d/cron reload >/dev/null 2>&1 || /etc/init.d/cron restart >/dev/null 2>&1 || true
	rm -f /tmp/luci-indexcache 2>/dev/null || true
}
exit 0
endef

define Package/$(PKG_NAME)/conffiles
/etc/config/lan_wake
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature





