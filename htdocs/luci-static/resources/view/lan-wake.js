'use strict';
'require view';
'require rpc';
'require ui';

var callList = rpc.declare({ object: 'lan-wake', method: 'list_devices' });
var callAdd = rpc.declare({ object: 'lan-wake', method: 'add_device', params: [ 'payload' ] });
var callUpdate = rpc.declare({ object: 'lan-wake', method: 'update_device', params: [ 'payload' ] });
var callDelete = rpc.declare({ object: 'lan-wake', method: 'delete_device', params: [ 'payload' ] });
var callWake = rpc.declare({ object: 'lan-wake', method: 'wake_device', params: [ 'payload' ] });
var callCheck = rpc.declare({ object: 'lan-wake', method: 'check_status', params: [ 'payload' ] });
var callCheckAll = rpc.declare({ object: 'lan-wake', method: 'check_all_status' });
var callDeps = rpc.declare({ object: 'lan-wake', method: 'get_dependencies' });
var callSettings = rpc.declare({ object: 'lan-wake', method: 'get_settings' });
var callUpdateSettings = rpc.declare({ object: 'lan-wake', method: 'update_settings', params: [ 'payload' ] });
var callUpdateOrder = rpc.declare({ object: 'lan-wake', method: 'update_order', params: [ 'payload' ] });
var callScanDevices = rpc.declare({ object: 'lan-wake', method: 'scan_devices' });
var callStartScan = rpc.declare({ object: 'lan-wake', method: 'start_scan_devices' });
var callGetScan = rpc.declare({ object: 'lan-wake', method: 'get_scan_devices', params: [ 'payload' ] });
var callListSchedules = rpc.declare({ object: 'lan-wake', method: 'list_schedules' });
var callGetSchedule = rpc.declare({ object: 'lan-wake', method: 'get_schedule', params: [ 'payload' ] });
var callAddSchedule = rpc.declare({ object: 'lan-wake', method: 'add_schedule', params: [ 'payload' ] });
var callUpdateSchedule = rpc.declare({ object: 'lan-wake', method: 'update_schedule', params: [ 'payload' ] });
var callDeleteSchedule = rpc.declare({ object: 'lan-wake', method: 'delete_schedule', params: [ 'payload' ] });
var callToggleSchedule = rpc.declare({ object: 'lan-wake', method: 'toggle_schedule', params: [ 'payload' ] });
var callRunSchedule = rpc.declare({ object: 'lan-wake', method: 'run_schedule', params: [ 'payload' ] });
var callScheduleLogs = rpc.declare({ object: 'lan-wake', method: 'get_schedule_logs', params: [ 'payload' ] });
var callScheduleStatus = rpc.declare({ object: 'lan-wake', method: 'get_schedule_status' });

var state = {
	devices: [],
	schedules: [],
	settings: {},
	deps: {},
	group: '',
	status: '',
	query: '',
	queryDraft: '',
	searchTimer: null,
	view: 'card',
	tab: 'devices',
	scheduleQuery: '',
	scheduleQueryDraft: '',
	scheduleFilter: '',
	scheduleDevice: '',
	scheduleSearchTimer: null,
	logFilter: 'all',
	logQuery: '',
	logLines: [],
	logStatus: {},
	timer: null,
	wakeTimer: null,
	uiTimer: null,
	initialCheckDone: false,
	refreshing: false,
	draggingId: null,
	backendRetry: null,
	backendRetryCount: 0,
	modalBlurTimer: null,
	modalOpen: false,
	modalRoot: null,
	deferredRender: false,
	scanning: false
};

var statusMeta = {
	online: { text: '在线', cls: 'online' },
	unknown: { text: '未知', cls: 'unknown' },
	offline: { text: '离线', cls: 'offline' },
	waking: { text: '唤醒中', cls: 'waking' },
	unchecked: { text: '未检测', cls: 'unchecked' }
};

var iconMap = {
	nas: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTQgNWMtMS4xMSAwLTIgLjg5LTIgMnYxMGMwIDEuMTEuODkgMiAyIDJoMTZjMS4xMSAwIDItLjg5IDItMlY3YzAtMS4xMS0uODktMi0yLTJ6bS41IDJhMSAxIDAgMCAxIDEgMWExIDEgMCAwIDEtMSAxYTEgMSAwIDAgMS0xLTFhMSAxIDAgMCAxIDEtMU03IDdoMTN2MTBIN3ptMSAxdjhoM1Y4em00IDB2OGgzVjh6bTQgMHY4aDNWOHpNOSA5aDF2MUg5em00IDBoMXYxaC0xem00IDBoMXYxaC0xeiIgLz4KPC9zdmc+Cg==',
	router: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgNDggNDgiPgoJPHBhdGggZD0iTTAgMGg0OHY0OEgweiIgZmlsbD0ibm9uZSIgLz4KCTxnIGZpbGw9Im5vbmUiPgoJCTxyZWN0IHdpZHRoPSI0MCIgaGVpZ2h0PSIxNCIgeD0iNCIgeT0iMjgiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS13aWR0aD0iNCIgcng9IjIiIC8+CgkJPHBhdGggc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSI0IiBkPSJNMTQgMzVoOCIgLz4KCQk8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiB4PSIzMCIgeT0iMzMiIGZpbGw9ImN1cnJlbnRDb2xvciIgcng9IjIiIC8+CgkJPHBhdGggc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSI0IiBkPSJNMTIgMjhWOG0yNCAyMFY4IiAvPgoJPC9nPgo8L3N2Zz4K',
	server: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTE1IDE3YTEgMSAwIDEgMCAxIDFhMSAxIDAgMCAwLTEtMW0tNiAwSDZhMSAxIDAgMCAwIDAgMmgzYTEgMSAwIDAgMCAwLTJtOSAwYTEgMSAwIDEgMCAxIDFhMSAxIDAgMCAwLTEtMW0tMy02YTEgMSAwIDEgMCAxIDFhMSAxIDAgMCAwLTEtMW0tNiAwSDZhMSAxIDAgMCAwIDAgMmgzYTEgMSAwIDAgMCAwLTJtOS02YTEgMSAwIDEgMCAxIDFhMSAxIDAgMCAwLTEtMW0wIDZhMSAxIDAgMSAwIDEgMWExIDEgMCAwIDAtMS0xbTQtNmEzIDMgMCAwIDAtMy0zSDVhMyAzIDAgMCAwLTMgM3YyYTMgMyAwIDAgMCAuNzggMkEzIDMgMCAwIDAgMiAxMXYyYTMgMyAwIDAgMCAuNzggMkEzIDMgMCAwIDAgMiAxN3YyYTMgMyAwIDAgMCAzIDNoMTRhMyAzIDAgMCAwIDMtM3YtMmEzIDMgMCAwIDAtLjc4LTJhMyAzIDAgMCAwIC43OC0ydi0yYTMgMyAwIDAgMC0uNzgtMkEzIDMgMCAwIDAgMjIgN1ptLTIgMTRhMSAxIDAgMCAxLTEgMUg1YTEgMSAwIDAgMS0xLTF2LTJhMSAxIDAgMCAxIDEtMWgxNGExIDEgMCAwIDEgMSAxWm0wLTZhMSAxIDAgMCAxLTEgMUg1YTEgMSAwIDAgMS0xLTF2LTJhMSAxIDAgMCAxIDEtMWgxNGExIDEgMCAwIDEgMSAxWm0wLTZhMSAxIDAgMCAxLTEgMUg1YTEgMSAwIDAgMS0xLTFWNWExIDEgMCAwIDEgMS0xaDE0YTEgMSAwIDAgMSAxIDFabS01LTJhMSAxIDAgMSAwIDEgMWExIDEgMCAwIDAtMS0xTTkgNUg2YTEgMSAwIDAgMCAwIDJoM2ExIDEgMCAwIDAgMC0yIiAvPgo8L3N2Zz4K',
	vm: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utd2lkdGg9IjIiIGQ9Ik0xIDIzaDEzVjEwSDF6bTktNGgxM1Y2SDEwem0tNS01aDEzVjFINXoiIC8+Cjwvc3ZnPgo=',
	pc: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgNTEyIDUxMiI+Cgk8cGF0aCBkPSJNMCAwaDUxMnY1MTJIMHoiIGZpbGw9Im5vbmUiIC8+Cgk8cGF0aCBmaWxsPSJjdXJyZW50Q29sb3IiIGQ9Ik0yOS42NSAxMTcuODl2Mjc2LjIyaDEyNC42MlYxMTcuODl6bTkwLjU1IDI1My4xNmExMSAxMSAwIDEgMSAxMS0xMWExMSAxMSAwIDAgMS0xMSAxMW0xOC0xODkuMTZINDUuNTZ2LTE2aDkyLjYzdjE2em0wLTMySDQ1LjU2di0xNmg5Mi42M3YxNnptMTUzIDE4OC41MWg3My4xdjM5LjcxaDQxLjc0djE2SDI0OS40OHYtMTZoNDEuNzRWMzM4LjR6bS0xMTgtMjIwLjUxVjMyMi40aDMwOS4xNVYxMTcuODlIMTczLjE5ek00NjYuMzUgMzA2LjRIMTg5LjE5VjEzMy44OWgyNzcuMTZ6IiAvPgo8L3N2Zz4K',
	laptop: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTIwIDE4YzEuMSAwIDItLjkgMi0yVjZjMC0xLjEtLjktMi0yLTJINGMtMS4xIDAtMiAuOS0yIDJ2MTBjMCAxLjEuOSAyIDIgMkgxYy0uNTUgMC0xIC40NS0xIDFzLjQ1IDEgMSAxaDIyYy41NSAwIDEtLjQ1IDEtMXMtLjQ1LTEtMS0xek01IDZoMTRjLjU1IDAgMSAuNDUgMSAxdjhjMCAuNTUtLjQ1IDEtMSAxSDVjLS41NSAwLTEtLjQ1LTEtMVY3YzAtLjU1LjQ1LTEgMS0xIiAvPgo8L3N2Zz4K',
	mini: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMTYgMTYiPgoJPHBhdGggZD0iTTAgMGgxNnYxNkgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTEgNmExIDEgMCAwIDAtMSAxdjNhMSAxIDAgMCAwIDEgMWgxNGExIDEgMCAwIDAgMS0xVjdhMSAxIDAgMCAwLTEtMXptMTEuNSAxYS41LjUgMCAxIDEgMCAxYS41LjUgMCAwIDEgMC0xbTIgMGEuNS41IDAgMSAxIDAgMWEuNS41IDAgMCAxIDAtMU0xIDcuNWEuNS41IDAgMCAxIC41LS41aDVhLjUuNSAwIDAgMSAwIDFoLTVhLjUuNSAwIDAgMS0uNS0uNU0xLjI1IDloNS41YS4yNS4yNSAwIDAgMSAwIC41aC01LjVhLjI1LjI1IDAgMCAxIDAtLjUiIC8+Cjwvc3ZnPgo=',
	game: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMzIgMzIiPgoJPHBhdGggZD0iTTAgMGgzMnYzMkgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTcuNTEgMjZhNS41IDUuNSAwIDAgMS0xLjQ0LS4xOUE1LjYgNS42IDAgMCAxIDIuMTkgMTlsMi4zMy04Ljg0YTUuNTQgNS41NCAwIDAgMSAyLjU5LTMuNDNhNS40MyA1LjQzIDAgMCAxIDQuMTUtLjU0QTUuNTIgNS41MiAwIDAgMSAxNC43IDloMi42YTUuNSA1LjUgMCAwIDEgMy40NC0yLjgxYTUuNDMgNS40MyAwIDAgMSA0LjE1LjU0YTUuNTcgNS41NyAwIDAgMSAyLjU5IDMuNDFMMjkuODEgMTlhNS42IDUuNiAwIDAgMS0zLjg5IDYuODNhNS40MyA1LjQzIDAgMCAxLTQuMTUtLjU0YTUuNTQgNS41NCAwIDAgMS0yLjU5LTMuNDFMMTkgMjFoLTZsLS4yMy44NmE1LjU0IDUuNTQgMCAwIDEtMi41OSAzLjQxYTUuNDYgNS40NiAwIDAgMS0yLjY3LjczTTkuODMgOGEzLjUgMy41IDAgMCAwLTEuNzIuNDZhMy42IDMuNiAwIDAgMC0xLjY2IDIuMTlsLTIuMzMgOC44NGEzLjYgMy42IDAgMCAwIDIuNDggNC4zOWEzLjQzIDMuNDMgMCAwIDAgMi42Mi0uMzRhMy41NCAzLjU0IDAgMCAwIDEuNjYtMi4xOUwxMS41IDE5aDlsLjYxIDIuMzVhMy41OCAzLjU4IDAgMCAwIDEuNjYgMi4xOWEzLjQ2IDMuNDYgMCAwIDAgMi42My4zNGEzLjU4IDMuNTggMCAwIDAgMi40Ny00LjM5bC0yLjMzLTguODRhMy41NSAzLjU1IDAgMCAwLTEuNjUtMi4xOWEzLjQ2IDMuNDYgMCAwIDAtMi42My0uMzRhMy41NSAzLjU1IDAgMCAwLTIuMzcgMi4yMmwtLjI0LjY2aC01LjNsLS4yNC0uNjZhMy41NiAzLjU2IDAgMCAwLTIuMzgtMi4yMmEzLjUgMy41IDAgMCAwLS45LS4xMiIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTEwIDE2YTIgMiAwIDEgMSAyLTJhMiAyIDAgMCAxLTIgMm0wLTIiIC8+Cgk8Y2lyY2xlIGN4PSIyMiIgY3k9IjEyIiByPSIxIiBmaWxsPSJjdXJyZW50Q29sb3IiIC8+Cgk8Y2lyY2xlIGN4PSIyMiIgY3k9IjE2IiByPSIxIiBmaWxsPSJjdXJyZW50Q29sb3IiIC8+Cgk8Y2lyY2xlIGN4PSIyMCIgY3k9IjE0IiByPSIxIiBmaWxsPSJjdXJyZW50Q29sb3IiIC8+Cgk8Y2lyY2xlIGN4PSIyNCIgY3k9IjE0IiByPSIxIiBmaWxsPSJjdXJyZW50Q29sb3IiIC8+Cjwvc3ZnPgo=',
	television: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNMy4yIDUuMnYxMi42aDE3LjZWNS4yek0yIDVhMSAxIDAgMCAxIDEtMWgxOGExIDEgMCAwIDEgMSAxdjEzYTEgMSAwIDAgMS0xIDFIM2ExIDEgMCAwIDEtMS0xem02IDE1LjljMC0uMzMxLjI2Ni0uNi42MDEtLjZIMTUuNGMuMzMyIDAgLjYwMS4yNzguNjAxLjZ2LjZIOHptMy42NjUtMTIuMDA0SDkuODFWMTVIOC43MTZWOC44OTZINi41NTh2LS45NDJoNS45NThsMS45MTkgNS44MTZoLjAyOWwxLjkyNC01LjgxNmgxLjE2N0wxNS4wNCAxNWgtMS4xOTZ6IiAvPgo8L3N2Zz4K',
	tv: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNMy4yIDUuMnYxMi42aDE3LjZWNS4yek0yIDVhMSAxIDAgMCAxIDEtMWgxOGExIDEgMCAwIDEgMSAxdjEzYTEgMSAwIDAgMS0xIDFIM2ExIDEgMCAwIDEtMS0xem02IDE1LjljMC0uMzMxLjI2Ni0uNi42MDEtLjZIMTUuNGMuMzMyIDAgLjYwMS4yNzguNjAxLjZ2LjZIOHptMy42NjUtMTIuMDA0SDkuODFWMTVIOC43MTZWOC44OTZINi41NTh2LS45NDJoNS45NThsMS45MTkgNS44MTZoLjAyOWwxLjkyNC01LjgxNmgxLjE2N0wxNS4wNCAxNWgtMS4xOTZ6IiAvPgo8L3N2Zz4K',
	tvbox: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNMy4yIDUuMnYxMi42aDE3LjZWNS4yek0yIDVhMSAxIDAgMCAxIDEtMWgxOGExIDEgMCAwIDEgMSAxdjEzYTEgMSAwIDAgMS0xIDFIM2ExIDEgMCAwIDEtMS0xem02IDE1LjljMC0uMzMxLjI2Ni0uNi42MDEtLjZIMTUuNGMuMzMyIDAgLjYwMS4yNzguNjAxLjZ2LjZIOHptMy42NjUtMTIuMDA0SDkuODFWMTVIOC43MTZWOC44OTZINi41NTh2LS45NDJoNS45NThsMS45MTkgNS44MTZoLjAyOWwxLjkyNC01LjgxNmgxLjE2N0wxNS4wNCAxNWgtMS4xOTZ6IiAvPgo8L3N2Zz4K',
	iot: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTEyIDNMMiAxMmgzdjhoMTR2LThoM3ptMCA1LjVjMi4zNCAwIDQuNDYuOTMgNiAyLjQ0bC0xLjIgMS4xOGE2LjggNi44IDAgMCAwLTQuOC0xLjk1Yy0xLjg4IDAtMy41OC43NC00LjggMS45NUw2IDEwLjk0YTguNTQgOC41NCAwIDAgMSA2LTIuNDRtMCAzLjMzYzEuNCAwIDIuNjcuNTYgMy42IDEuNDdsLTEuMiAxLjE3YTMuNCAzLjQgMCAwIDAtMi40LS45N2MtLjk0IDAtMS43OS4zNy0yLjQuOTdMOC40IDEzLjNhNS4xMyA1LjEzIDAgMCAxIDMuNi0xLjQ3bTAgMy4zNGMuOTQgMCAxLjcuNzQgMS43IDEuNjZzLS43NiAxLjY3LTEuNyAxLjY3cy0xLjctLjc1LTEuNy0xLjY3cy43Ni0xLjY2IDEuNy0xLjY2IiAvPgo8L3N2Zz4K',
	smart_home: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTEyIDNMMiAxMmgzdjhoMTR2LThoM3ptMCA1LjVjMi4zNCAwIDQuNDYuOTMgNiAyLjQ0bC0xLjIgMS4xOGE2LjggNi44IDAgMCAwLTQuOC0xLjk1Yy0xLjg4IDAtMy41OC43NC00LjggMS45NUw2IDEwLjk0YTguNTQgOC41NCAwIDAgMSA2LTIuNDRtMCAzLjMzYzEuNCAwIDIuNjcuNTYgMy42IDEuNDdsLTEuMiAxLjE3YTMuNCAzLjQgMCAwIDAtMi40LS45N2MtLjk0IDAtMS43OS4zNy0yLjQuOTdMOC40IDEzLjNhNS4xMyA1LjEzIDAgMCAxIDMuNi0xLjQ3bTAgMy4zNGMuOTQgMCAxLjcuNzQgMS43IDEuNjZzLS43NiAxLjY3LTEuNyAxLjY3cy0xLjctLjc1LTEuNy0xLjY3cy43Ni0xLjY2IDEuNy0xLjY2IiAvPgo8L3N2Zz4K',
	devboard: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMTYgMTYiPgoJPHBhdGggZD0iTTAgMGgxNnYxNkgweiIgZmlsbD0ibm9uZSIgLz4KCTxnIGZpbGw9ImN1cnJlbnRDb2xvciI+CgkJPHBhdGggZD0iTTExLjUgMmEuNS41IDAgMCAxIC41LjV2N2EuNS41IDAgMCAxLTEgMHYtN2EuNS41IDAgMCAxIC41LS41bTIgMGEuNS41IDAgMCAxIC41LjV2N2EuNS41IDAgMCAxLTEgMHYtN2EuNS41IDAgMCAxIC41LS41bS0xMCA4YS41LjUgMCAwIDAgMCAxaDZhLjUuNSAwIDAgMCAwLTF6bTAgMmEuNS41IDAgMCAwIDAgMWg2YS41LjUgMCAwIDAgMC0xek01IDNhMSAxIDAgMCAwLTEgMWgtLjVhLjUuNSAwIDAgMCAwIDFINHYxaC0uNWEuNS41IDAgMCAwIDAgMUg0YTEgMSAwIDAgMCAxIDF2LjVhLjUuNSAwIDAgMCAxIDBWOGgxdi41YS41LjUgMCAwIDAgMSAwVjhhMSAxIDAgMCAwIDEtMWguNWEuNS41IDAgMCAwIDAtMUg5VjVoLjVhLjUuNSAwIDAgMCAwLTFIOWExIDEgMCAwIDAtMS0xdi0uNWEuNS41IDAgMCAwLTEgMFYzSDZ2LS41YS41LjUgMCAwIDAtMSAwem0wIDFoM3YzSDV6bTYuNSA3YS41LjUgMCAwIDAtLjUuNXYxYS41LjUgMCAwIDAgLjUuNWgyYS41LjUgMCAwIDAgLjUtLjV2LTFhLjUuNSAwIDAgMC0uNS0uNXoiIC8+CgkJPHBhdGggZD0iTTEgMmEyIDIgMCAwIDEgMi0yaDExYTIgMiAwIDAgMSAyIDJ2MTFhMiAyIDAgMCAxLTIgMkgzYTIgMiAwIDAgMS0yLTJ2LTJILjVhLjUuNSAwIDAgMS0uNS0uNXYtMUEuNS41IDAgMCAxIC41IDlIMVY4SC41YS41LjUgMCAwIDEtLjUtLjV2LTFBLjUuNSAwIDAgMSAuNSA2SDFWNUguNWEuNS41IDAgMCAxLS41LS41di0yQS41LjUgMCAwIDEgLjUgMnptMSAxMWExIDEgMCAwIDAgMSAxaDExYTEgMSAwIDAgMCAxLTFWMmExIDEgMCAwIDAtMS0xSDNhMSAxIDAgMCAwLTEgMXoiIC8+Cgk8L2c+Cjwvc3ZnPgo=',
	other: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxwYXRoIGZpbGw9ImN1cnJlbnRDb2xvciIgZD0iTTQgMjBxLS44MjUgMC0xLjQxMi0uNTg3VDIgMThWNnEwLS44MjUuNTg4LTEuNDEyVDQgNGgxN3EuNDI1IDAgLjcxMy4yODhUMjIgNXQtLjI4OC43MTNUMjEgNkg0djEyaDFxLjQyNSAwIC43MTMuMjg4VDYgMTl0LS4yODguNzEzVDUgMjB6bTE2LTJ2LThoLTR2OHptLTQuNSAycS0uNjI1IDAtMS4wNjItLjQzN1QxNCAxOC41di05cTAtLjYyNS40MzgtMS4wNjJUMTUuNSA4aDVxLjYyNSAwIDEuMDYzLjQzOFQyMiA5LjV2OXEwIC42MjUtLjQzNyAxLjA2M1QyMC41IDIwem0yLjUtNy41cS4zMjUgMCAuNTM4LS4yMjV0LjIxMi0uNTI1cTAtLjMyNS0uMjEzLS41MzdUMTggMTFxLS4zIDAtLjUyNS4yMTN0LS4yMjUuNTM3cTAgLjMuMjI1LjUyNVQxOCAxMi41bS05LjcgNi43NzVMOCAxOC4yNXEtLjQ3NS0uNDI1LS43MzctMVQ3IDE2dC4yNjMtMS4yNXQuNzM3LTFsLjMtMS4wMjVxLjEtLjMyNS4zNS0uNTI1dC42LS4yaDEuNXEuMzUgMCAuNi4ydC4zNS41MjVsLjMgMS4wMjVxLjQ3NS40MjUuNzM4IDFUMTMgMTZ0LS4yNjIgMS4yNXQtLjczOCAxbC0uMyAxLjAyNXEtLjEuMzI1LS4zNS41MjV0LS42LjJoLTEuNXEtLjM1IDAtLjYtLjJ0LS4zNS0uNTI1TTEwIDE3LjVxLjY1IDAgMS4wNzUtLjQzN1QxMS41IDE2dC0uNDUtMS4wNjJUMTAgMTQuNXQtMS4wNS40MjVUOC41IDE2dC40MjUgMS4wNzVUMTAgMTcuNW04LTMuNSIgLz4KPC9zdmc+Cg=='
};

var scheduleIcon = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxZW0iIGhlaWdodD0iMWVtIiB2aWV3Qm94PSIwIDAgMjQgMjQiPgoJPHBhdGggZD0iTTAgMGgyNHYyNEgweiIgZmlsbD0ibm9uZSIgLz4KCTxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS13aWR0aD0iMiI+CgkJPGNpcmNsZSBjeD0iMTIiIGN5PSIxMyIgcj0iOCIgLz4KCQk8cGF0aCBkPSJNMTIgOXY0bDIgMk01IDNMMiA2bTIwIDBsLTMtM002LjM4IDE4LjdMNCAyMW0xMy42NC0yLjMzTDIwIDIxIiAvPgoJPC9nPgo8L3N2Zz4K';

var statIcons = {
	calendar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIxLjkiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNSIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE2IiByeD0iMiIvPjxwYXRoIGQ9Ik0zIDEwaDE4TTggM3Y0TTE2IDN2NCIvPjwvc3ZnPg==',
	check: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIyLjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTUgMTNsNCA0TDE5IDciLz48L3N2Zz4=',
	clock: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIxLjkiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iOSIvPjxwYXRoIGQ9Ik0xMiA3djVsMyAyIi8+PC9zdmc+',
	cross: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxjaXJjbGUgY3g9IjEyIiBjeT0iMTIiIHI9IjkiLz48cGF0aCBkPSJNOCA4bDggOE0xNiA4bC04IDgiLz48L3N2Zz4=',
	bolt: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5qb2luPSJyb3VuZCI+PHBhdGggZD0iTTEzIDIgNCAxNGg2bC0xIDggOS0xMmgtNmwxLTh6Ii8+PC9zdmc+'
};

function statIcon(name) {
	return E('span', { 'class': 'lw-svg-icon lw-stat-svg', 'style': '--lw-icon-url:url("' + statIcons[name] + '")', 'aria-hidden': 'true' });
}

function apiError(res, fallback) {
	if (!res || res.success === false)
		throw new Error((res && res.message) || fallback || '操作失败');
	return res;
}

function loadSchedulesSafe() {
	return callListSchedules().catch(function() {
		return { success: true, data: { schedules: [] } };
	});
}

function fmtTime(ts) {
	var n = parseInt(ts || '0', 10);
	if (!n)
		return '从未';
	var diff = Math.max(0, Math.floor(Date.now() / 1000) - n);
	if (diff < 60)
		return diff + ' 秒前';
	if (diff < 3600)
		return Math.floor(diff / 60) + ' 分钟前';
	if (diff < 86400)
		return Math.floor(diff / 3600) + ' 小时前';
	return new Date(n * 1000).toLocaleString();
}

function elapsed(ts) {
	var n = parseInt(ts || '0', 10);
	if (!n)
		return '00:00';
	var diff = Math.max(0, Math.floor(Date.now() / 1000) - n);
	var m = Math.floor(diff / 60);
	var s = diff % 60;
	return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function normalizeStatus(s) {
	return statusMeta[s] ? s : 'unchecked';
}

function enabled(d) {
	return d.enabled !== '0';
}

function filteredDevices() {
	var q = (state.query || '').toLowerCase();
	return state.devices.filter(function(d) {
		var st = normalizeStatus(d.status);
		var text = [ d.name, d.ip, d.mac ].join(' ').toLowerCase();
		return (!state.status || state.status === st) &&
			(!q || text.indexOf(q) >= 0);
	});
}

var weekNames = [ '周日', '周一', '周二', '周三', '周四', '周五', '周六' ];
var dayLabels = [ [ '1', '周一' ], [ '2', '周二' ], [ '3', '周三' ], [ '4', '周四' ], [ '5', '周五' ], [ '6', '周六' ], [ '7', '周日' ] ];

function pad2(n) {
	return (n < 10 ? '0' : '') + n;
}

function parseYmd(v) {
	var p = String(v || '').split('-');
	if (p.length !== 3)
		return null;
	var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
	if (isNaN(d.getTime()))
		return null;
	return d;
}

function ymdString(d) {
	return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function scheduleDays(s) {
	if (s.repeat === 'daily' || !s.repeat)
		return [ 1, 2, 3, 4, 5, 6, 7 ];
	if (s.repeat === 'workday')
		return [ 1, 2, 3, 4, 5 ];
	if (s.repeat === 'weekend')
		return [ 6, 7 ];
	return String(s.days || '').split(',').filter(function(v) {
		return /^[1-7]$/.test(v);
	}).map(function(v) { return parseInt(v, 10); });
}

function scheduleDayMatch(s, date) {
	if (s.mode === 'once')
		return String(s.date || '') === ymdString(date);
	var dow = date.getDay() === 0 ? 7 : date.getDay();
	if (scheduleDays(s).indexOf(dow) < 0)
		return false;
	var today = ymdString(date);
	if (s.start_date && today < s.start_date)
		return false;
	if (s.end_date && today > s.end_date)
		return false;
	return true;
}

function scheduleNextRuns(s, limit) {
	var out = [];
	var hhmm = String(s.time || '00:00').split(':');
	var hh = parseInt(hhmm[0], 10);
	var mm = parseInt(hhmm[1], 10);
	if (isNaN(hh) || isNaN(mm))
		return out;
	var now = new Date();
	var base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	for (var i = 0; i < 180 && out.length < limit; i++) {
		var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
		if (!scheduleDayMatch(s, d))
			continue;
		var candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm, 0, 0);
		if (candidate.getTime() <= now.getTime() + 30000)
			continue;
		out.push(candidate);
	}
	return out;
}

function fmtScheduleTime(d) {
	var now = new Date();
	var base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	var target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
	var diff = Math.round((target.getTime() - base.getTime()) / 86400000);
	var prefix;
	if (diff === 0)
		prefix = '今天';
	else if (diff === 1)
		prefix = '明天';
	else if (diff > 1 && diff < 7)
		prefix = weekNames[d.getDay()];
	else
		prefix = pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
	return prefix + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function fmtLastRun(ts) {
	var n = parseInt(ts, 10);
	if (isNaN(n) || n < 1000000000)
		return ts;
	var d = new Date(n * 1000);
	return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function fmtRelativeMinutes(d) {	var diff = Math.max(0, Math.round((d.getTime() - Date.now()) / 60000));
	if (diff < 60)
		return diff + ' 分钟后';
	var hours = Math.floor(diff / 60);
	var mins = diff % 60;
	if (hours < 24)
		return hours + ' 小时' + (mins ? ' ' + mins + ' 分' : '') + '后';
	return Math.floor(hours / 24) + ' 天后';
}

function nextScheduleView() {
	var now = new Date();
	var base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	var best = null;
	state.schedules.forEach(function(s) {
		if (s.enabled === '0')
			return;
		var next = nextRunOf(s);
		if (next && (!best || next.getTime() < best.getTime()))
			best = next;
	});
	if (!best)
		return { text: '—', hint: '暂无计划' };
	var day = Math.round((new Date(best.getFullYear(), best.getMonth(), best.getDate()).getTime() - base.getTime()) / 86400000);
	var hint;
	if (day === 0)
		hint = '今晚';
	else if (day === 1)
		hint = '明天';
	else if (day > 1 && day < 7)
		hint = weekNames[best.getDay()];
	else
		hint = pad2(best.getMonth() + 1) + '-' + pad2(best.getDate());
	return { text: pad2(best.getHours()) + ':' + pad2(best.getMinutes()), hint: hint };
}

function scheduleRuleText(s) {
	if (s.mode === 'once')
		return String(s.date || '') + ' 仅执行一次';
	var repeat = s.repeat || 'daily';
	if (repeat === 'daily')
		return '每天 ' + s.time;
	if (repeat === 'workday')
		return '周一至周五 ' + s.time;
	if (repeat === 'weekend')
		return '周六、周日 ' + s.time;
	var names = scheduleDays(s).map(function(d) {
		var label = dayLabels.filter(function(x) { return x[0] === String(d); })[0];
		return label ? label[1].replace('周', '') : '';
	}).filter(function(v) { return v; });
	return '每周' + names.join('、') + ' ' + s.time;
}

function scheduleRuleDetail(s) {
	var parts = [];
	if (s.mode === 'once') {
		parts.push(String(s.date || '') + ' ' + String(s.time || '') + ' 唤醒');
		parts.push('执行后自动停用');
	}
	else {
		parts.push(scheduleRuleText(s) + ' 唤醒');
		if (s.start_date || s.end_date)
			parts.push('生效 ' + (s.start_date || '不限') + ' ~ ' + (s.end_date || '不限'));
	}
	if (s.skip_if_online !== '0')
		parts.push('在线跳过');
	if (String(s.retry || '0') !== '0')
		parts.push('失败重试 ' + s.retry + ' 次');
	if (s.verify !== '0')
		parts.push('唤醒后自动检测');
	return parts.join(' · ');
}

function scheduleLastView(s) {
	if (s.last_result === 'success')
		return { cls: 'success', text: '成功' };
	if (s.last_result === 'failed')
		return { cls: 'failed', text: '失败' };
	if (s.last_result === 'skipped')
		return { cls: 'skipped', text: '在线跳过' };
	if (s.last_result === 'pending')
		return { cls: 'pending', text: '进行中' };
	if (s.enabled === '0')
		return { cls: 'paused', text: '已暂停' };
	if (s.mode === 'once' && !nextRunOf(s))
		return { cls: 'success', text: '已完成' };
	return { cls: 'idle', text: '未执行' };
}

function scheduleChip(s) {
	if (s.mode === 'once')
		return { cls: 'once', text: '仅一次' };
	if (s.repeat === 'workday')
		return { cls: 'workday', text: '工作日' };
	if (s.repeat === 'weekend')
		return { cls: 'weekend', text: '周末' };
	if (s.repeat === 'custom')
		return { cls: 'custom', text: '自定义' };
	return { cls: 'daily', text: '每天' };
}

function deviceById(id) {
	return state.devices.filter(function(d) { return d.id === id; })[0] || null;
}

function schedulesForDevice(id) {
	return state.schedules.filter(function(s) { return s.device === id; });
}

function nextRunOf(s) {
	var runs = scheduleNextRuns(s, 1);
	return runs.length ? runs[0] : null;
}

function isScheduleExpired(s) {
	return s.mode === 'once' && s.enabled !== '0' && !nextRunOf(s) && s.last_result !== 'pending';
}

function filteredSchedules() {
	var q = (state.scheduleQuery || '').toLowerCase();
	return state.schedules.slice().sort(function(a, b) {
		var an = nextRunOf(a);
		var bn = nextRunOf(b);
		if (!an && !bn)
			return String(a.name || '').localeCompare(String(b.name || ''));
		if (!an)
			return 1;
		if (!bn)
			return -1;
		return an.getTime() - bn.getTime();
	}).filter(function(s) {
		var dev = deviceById(s.device);
		var text = [ s.name, dev ? dev.name : '', dev ? dev.ip : '' ].join(' ').toLowerCase();
		if (state.scheduleDevice && s.device !== state.scheduleDevice)
			return false;
		if (state.scheduleFilter === 'enabled' && s.enabled === '0')
			return false;
		if (state.scheduleFilter === 'paused' && s.enabled !== '0')
			return false;
		if (state.scheduleFilter === 'once' && s.mode !== 'once')
			return false;
		return !q || text.indexOf(q) >= 0;
	});
}

function scheduleGroup(s) {
	var next = nextRunOf(s);
	if (s.enabled === '0')
		return { key: 'paused', title: '已暂停', order: 90 };
	if (!next)
		return { key: 'none', title: '已过期 / 已完成', order: 80 };
	var now = new Date();
	var base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	var target = new Date(next.getFullYear(), next.getMonth(), next.getDate());
	var diff = Math.round((target.getTime() - base.getTime()) / 86400000);
	if (diff === 0)
		return { key: 'today', title: '今天', sub: (next.getMonth() + 1) + ' 月 ' + next.getDate() + ' 日 · ' + weekNames[next.getDay()], order: 10 };
	if (diff === 1)
		return { key: 'tomorrow', title: '明天', sub: (next.getMonth() + 1) + ' 月 ' + next.getDate() + ' 日 · ' + weekNames[next.getDay()], order: 20 };
	if (diff < 7)
		return { key: 'week', title: '本周稍后', sub: '未来 7 天', order: 30 };
	return { key: 'later', title: '以后', sub: '7 天之后', order: 40 };
}

function sortDevices(devices) {
	return (devices || []).slice().sort(function(a, b) {
		var ao = parseInt(a.order || '999999', 10);
		var bo = parseInt(b.order || '999999', 10);
		if (ao !== bo)
			return ao - bo;
		return String(a.name || '').localeCompare(String(b.name || ''));
	});
}

function saveDeviceOrder(root) {
	state.devices.forEach(function(d, i) {
		d.order = String(i + 1);
	});
	return callUpdateOrder({ ids: state.devices.map(function(d) { return d.id; }) }).then(function(res) {
		apiError(res);
		return reload(root);
	}).catch(function(err) {
		ui.addNotification(null, E('p', err.message || '保存排序失败'), 'danger');
		return reload(root);
	});
}

function reorderVisibleDevices(dragId, targetId, after, root) {
	if (!dragId || !targetId || dragId === targetId)
		return;

	var visible = filteredDevices().map(function(d) { return d.id; });
	var from = visible.indexOf(dragId);
	var to = visible.indexOf(targetId);
	if (from < 0 || to < 0)
		return;

	visible.splice(from, 1);
	if (from < to)
		to--;
	visible.splice(to + (after ? 1 : 0), 0, dragId);

	var order = {};
	var next = 0;
	visible.forEach(function(id) { order[id] = next++; });
	state.devices.forEach(function(d) {
		if (order[d.id] == null)
			order[d.id] = next++;
	});
	state.devices.sort(function(a, b) { return order[a.id] - order[b.id]; });
	renderBody(root);
	saveDeviceOrder(root);
}

function clearDropTargets(root) {
	if (!root)
		return;
	root.querySelectorAll('.lw-card.is-drop-target').forEach(function(el) {
		el.classList.remove('is-drop-target');
	});
}

function counts() {
	var c = { total: state.devices.length, online: 0, offline: 0, waking: 0, unknown: 0, enabled: 0 };
	state.devices.forEach(function(d) {
		var st = normalizeStatus(d.status);
		if (st === 'online') c.online++;
		if (st === 'offline') c.offline++;
		if (st === 'waking') c.waking++;
		if (st === 'unknown' || st === 'unchecked') c.unknown++;
		if (enabled(d)) c.enabled++;
	});
	return c;
}

function field(name, label, value, type, placeholder) {
	return E('label', { 'class': 'lw-field' }, [
		E('span', {}, label),
		E('input', {
			name: name,
			type: type || 'text',
			value: value || '',
			placeholder: placeholder || ''
		})
	]);
}

function selectField(name, label, value, options) {
	return E('label', { 'class': 'lw-field' }, [
		E('span', {}, label),
		E('select', { name: name }, options.map(function(o) {
			var attrs = { value: o[0] };
			if (String(value || '') === String(o[0]))
				attrs.selected = 'selected';
			return E('option', attrs, o[1]);
		}))
	]);
}

function iconPreviewField(value) {
	return E('div', { 'class': 'lw-field lw-icon-preview-field' }, [
		E('span', {}, '设备图标'),
		E('div', { 'class': 'lw-icon-preview' }, [
			E('span', { 'class': 'lw-icon-preview-symbol' }, renderIcon(value || 'pc'))
		])
	]);
}

function scheduleAlarmIcon() {
	return E('span', {
		'class': 'lw-schedule-alarm',
		'aria-hidden': 'true',
		'style': '--lw-schedule-icon:url("' + scheduleIcon + '")'
	});
}

function optionField(value, label, selected) {
	var attrs = { value: value };
	if (selected)
		attrs.selected = 'selected';
	return E('option', attrs, label);
}

function scheduleField(d) {
	var repeat = d.schedule_repeat || 'daily';
	var days = d.schedule_days ? String(d.schedule_days).split(',') : [];
	var disabled = d.schedule_enabled !== '1';
	var timeAttrs = {
		name: 'schedule_time',
		type: 'time',
		value: d.schedule_time || '09:00'
	};
	var repeatAttrs = {
		name: 'schedule_repeat'
	};
	var dayLabels = [
		[ '1', '周一' ], [ '2', '周二' ], [ '3', '周三' ], [ '4', '周四' ],
		[ '5', '周五' ], [ '6', '周六' ], [ '7', '周日' ]
	];
	if (disabled) {
		timeAttrs.disabled = 'disabled';
		repeatAttrs.disabled = 'disabled';
	}

	return E('div', { 'class': 'lw-field lw-schedule-box' }, [
		E('span', {}, '定时唤醒'),
		E('div', { 'class': 'lw-schedule-fields' }, [
			E('input', timeAttrs),
			E('select', repeatAttrs, [
				optionField('daily', '每日', repeat === 'daily'),
				optionField('workday', '工作日', repeat === 'workday'),
				optionField('weekend', '周末', repeat === 'weekend'),
				optionField('custom', '自定义', repeat === 'custom')
			])
		]),
		E('div', { 'class': 'lw-schedule-days' + (repeat === 'custom' ? '' : ' hidden') }, dayLabels.map(function(item) {
			return E('label', {}, [
				scheduleDayInput(item[0], days.indexOf(item[0]) >= 0, disabled),
				E('span', {}, item[1])
			]);
		}))
	]);
}

function renderIcon(value) {
	var icon = iconMap[value] || iconMap.other;
	if (String(icon).indexOf('data:image/svg+xml') === 0)
		return E('span', {
			'class': 'lw-svg-icon',
			'style': '--lw-icon-url:url("' + icon + '")'
		});
	return icon;
}

function toggleField(name, label, value) {
	return E('label', { 'class': 'lw-toggle' }, [
		E('span', {}, label),
		checkboxInput(name, value === '1' || value === true)
	]);
}

function checkboxInput(name, checked) {
	var attrs = { name: name, type: 'checkbox', autocomplete: 'off' };
	if (checked)
		attrs.checked = 'checked';
	return E('input', attrs);
}

function scheduleDayInput(day, checked, disabled) {
	var attrs = {
		type: 'checkbox',
		name: 'schedule_day_' + day,
		autocomplete: 'off'
	};
	if (checked)
		attrs.checked = 'checked';
	if (disabled)
		attrs.disabled = 'disabled';
	return E('input', attrs);
}

function textareaField(name, label, value, placeholder) {
	return E('label', { 'class': 'lw-field lw-wide' }, [
		E('span', {}, label),
		E('textarea', { name: name, placeholder: placeholder || '' }, value || '')
	]);
}

function formatMac(mac) {
	if (!mac || mac === '-')
		return '-';
	return String(mac).toUpperCase();
}

function scrollModalToBottom(body) {
	var node = body;
	while (node && node !== document.body) {
		if (node.scrollHeight > node.clientHeight) {
			node.scrollTop = node.scrollHeight;
			return;
		}
		node = node.parentNode;
	}
	window.scrollTo(0, document.body.scrollHeight);
}

function fillScannedDevice(body, item) {
	var name = body.querySelector('[name="name"]');
	var mac = body.querySelector('[name="mac"]');
	var ip = body.querySelector('[name="ip"]');
	var broadcast = body.querySelector('[name="broadcast"]');
	var title = item.hostname && item.hostname !== '-' ? item.hostname : item.ip;

	if (name && title)
		name.value = title;
	if (mac && item.mac && item.mac !== '-')
		mac.value = formatMac(item.mac);
	if (ip && item.ip)
		ip.value = item.ip;
	if (broadcast && item.ip) {
		var b = broadcastFromIp(item.ip);
		if (b) {
			broadcast.value = b;
			broadcast.setAttribute('data-auto-broadcast', '1');
		}
	}
	scrollModalToBottom(body);
}

function renderScanResults(body, wrap, items) {
	if (!items || !items.length) {
		wrap.innerHTML = '';
		wrap.appendChild(E('div', { 'class': 'lw-scan-empty' }, '未发现在线设备'));
		return;
	}

	wrap.innerHTML = '';
	wrap.appendChild(E('div', { 'class': 'lw-scan-table' }, [
		E('div', { 'class': 'lw-scan-row lw-scan-head' }, [
			E('div', {}, 'IP 地址'),
			E('div', {}, 'MAC 地址'),
			E('div', {}, 'MAC 厂商'),
			E('div', {}, '主机名'),
			E('div', {}, '操作')
		])
	].concat(items.map(function(item) {
		return E('div', { 'class': 'lw-scan-row' }, [
			E('div', {}, item.ip || '-'),
			E('div', {}, formatMac(item.mac)),
			E('div', {}, item.vendor || '-'),
			E('div', {}, item.hostname || '-'),
			E('div', {}, E('button', {
				'class': 'btn',
				click: function(ev) {
					ev.preventDefault();
					fillScannedDevice(body, item);
				}
			}, '填入'))
		]);
	}))));
}

function scanDevices(body, btn, wrap) {
	var old = btn.textContent;
	var pollCount = 0;
	btn.disabled = true;
	btn.classList.add('is-loading');
	btn.textContent = '扫描中';
	wrap.innerHTML = '';
	wrap.appendChild(E('div', { 'class': 'lw-scan-empty' }, '正在扫描在线设备...'));

	function finish() {
		btn.disabled = false;
		btn.classList.remove('is-loading');
		btn.textContent = old;
	}

	function legacyScan() {
		return callScanDevices().then(function(res) {
			apiError(res);
			renderScanResults(body, wrap, (res.data && res.data.devices) || []);
		});
	}

	function poll(jobId) {
		return callGetScan({ job_id: jobId }).then(function(res) {
			apiError(res);
			pollCount++;
			if (res.data && res.data.status === 'done') {
				renderScanResults(body, wrap, res.data.devices || []);
				return;
			}
			if (res.data && res.data.status === 'error')
				throw new Error(res.message || '扫描失败');
			if (pollCount > 90)
				throw new Error('扫描超时，请稍后重试');
			wrap.innerHTML = '';
			wrap.appendChild(E('div', { 'class': 'lw-scan-empty' }, '正在扫描在线设备...' + (res.data && res.data.scanned ? ' 已发现 ' + res.data.scanned + ' 台' : '')));
			return new Promise(function(resolve) {
				window.setTimeout(resolve, 800);
			}).then(function() {
				return poll(jobId);
			});
		});
	}

	return callStartScan().then(function(res) {
		apiError(res);
		if (!res.data || !res.data.job_id)
			return legacyScan();
		return poll(res.data.job_id);
	}).catch(function(err) {
		wrap.innerHTML = '';
		wrap.appendChild(E('div', { 'class': 'lw-scan-empty lw-scan-error' }, err.message || '扫描失败'));
	}).finally(function() {
		finish();
	});
}

function scanPanel(body) {
	var results = E('div', { 'class': 'lw-scan-results' });
	var btn = E('button', {
		'class': 'btn cbi-button-positive',
		click: function(ev) {
			ev.preventDefault();
			scanDevices(body, ev.currentTarget, results);
		}
	}, '扫描在线设备');

	return E('div', { 'class': 'lw-scan-panel lw-wide' }, [
		E('div', { 'class': 'lw-scan-title' }, [
			E('span', {}, '设备扫描'),
			btn
		]),
		results
	]);
}

function getFormData(node) {
	var data = {};
	var scheduleDays = [];
	Array.prototype.forEach.call(node.querySelectorAll('[name]'), function(el) {
		if (el.name.indexOf('schedule_day_') === 0 || el.name.indexOf('day_') === 0) {
			if (el.checked)
				scheduleDays.push(el.name.replace('schedule_day_', '').replace('day_', ''));
		}
		else if (el.type === 'checkbox')
			data[el.name] = el.checked ? '1' : '0';
		else
			data[el.name] = el.value.trim();
	});
	data.schedule_days = scheduleDays.join(',');
	if (!data.broadcast && data.ip) {
		var p = data.ip.split('.');
		if (p.length === 4)
			data.broadcast = p[0] + '.' + p[1] + '.' + p[2] + '.255';
	}
	return data;
}

function broadcastFromIp(ip) {
	var p = (ip || '').split('.');
	if (p.length !== 4)
		return '';
	for (var i = 0; i < 4; i++) {
		if (!/^\d{1,3}$/.test(p[i]) || +p[i] < 0 || +p[i] > 255)
			return '';
	}
	return p[0] + '.' + p[1] + '.' + p[2] + '.255';
}

function validateDevice(data) {
	if (!data.name)
		return '请输入设备名称';
	if (!/^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/.test(data.mac))
		return 'MAC 地址格式错误';
	if (data.ip && !/^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/.test(data.ip))
		return 'IP 地址格式错误';
	var port = parseInt(data.port || '9', 10);
	if (!port || port < 1 || port > 65535)
		return 'WOL 端口必须为 1 到 65535';
	if (data.schedule_enabled === '1') {
		if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(data.schedule_time || ''))
			return '定时唤醒时间必须为 00:00 到 23:59';
		if ([ 'daily', 'workday', 'weekend', 'custom' ].indexOf(data.schedule_repeat) < 0)
			return '定时唤醒重复规则无效';
		if (data.schedule_repeat === 'custom' && !data.schedule_days)
			return '请选择定时唤醒的自定义日期';
	}
	return null;
}

function reload(root) {
	return Promise.all([
		callList(), callDeps(), callSettings(), loadSchedulesSafe(),
		callScheduleStatus().catch(function() { return { success: true, data: {} }; }),
		callScheduleLogs({ limit: 1000 }).catch(function() { return { success: true, data: { items: [] } }; })
	]).then(function(res) {
		state.devices = sortDevices((res[0].data && res[0].data.devices) || []);
		state.deps = res[1].data || {};
		state.settings = res[2].data || {};
		state.schedules = (res[3] && res[3].data && res[3].data.schedules) || [];
		state.logStatus = (res[4] && res[4].data) || {};
		state.logLines = (res[5] && res[5].data && res[5].data.items) || [];
		if (root) {
			if (state.modalOpen) {
				state.modalRoot = root;
				state.deferredRender = true;
				setMainBlur(root, true);
				return;
			}
			renderBody(root);
			startTimers(root);
		}
	});
}

function loadData() {
	return Promise.all([
		callList(), callDeps(), callSettings(), loadSchedulesSafe(),
		callScheduleStatus().catch(function() { return { success: true, data: {} }; }),
		callScheduleLogs({ limit: 1000 }).catch(function() { return { success: true, data: { items: [] } }; })
	]).then(function(res) {
		return { ok: true, data: res };
	}).catch(function(err) {
		return { ok: false, error: err };
	});
}

function applyLoadedData(data) {
	var res = data && data.ok === true ? data.data : data;
	state.devices = sortDevices((res[0].data && res[0].data.devices) || []);
	state.deps = res[1].data || {};
	state.settings = res[2].data || {};
	state.schedules = (res[3] && res[3].data && res[3].data.schedules) || [];
	state.logStatus = (res[4] && res[4].data) || {};
	state.logLines = (res[5] && res[5].data && res[5].data.items) || [];
	state.backendRetryCount = 0;
}

function parseCssColor(value) {
	var m, p, n;

	if (!value || value === 'transparent')
		return null;

	m = String(value).match(/^rgba?\(([^)]+)\)$/i);
	if (m) {
		p = m[1].split(',').map(function(v) { return v.trim(); });
		if (p.length < 3)
			return null;
		if (p.length > 3 && parseFloat(p[3]) === 0)
			return null;
		return {
			r: Math.max(0, Math.min(255, parseFloat(p[0]) || 0)),
			g: Math.max(0, Math.min(255, parseFloat(p[1]) || 0)),
			b: Math.max(0, Math.min(255, parseFloat(p[2]) || 0))
		};
	}

	m = String(value).match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
	if (!m)
		return null;

	n = m[1];
	if (n.length === 3)
		n = n.charAt(0) + n.charAt(0) + n.charAt(1) + n.charAt(1) + n.charAt(2) + n.charAt(2);

	return {
		r: parseInt(n.substr(0, 2), 16),
		g: parseInt(n.substr(2, 2), 16),
		b: parseInt(n.substr(4, 2), 16)
	};
}

function backgroundColorOf(node) {
	var el = node, c;

	while (el && el.nodeType === 1) {
		c = parseCssColor(window.getComputedStyle(el).backgroundColor);
		if (c)
			return c;
		el = el.parentElement;
	}

	return null;
}

function actualPageBackground(node) {
	var probes = [], el = node && node.parentElement;
	var i, c;

	while (el) {
		probes.push(el);
		el = el.parentElement;
	}

	[ '#maincontent', '#content', '.main', '.main-content', 'body', 'html' ].forEach(function(selector) {
		var found = document.querySelector(selector);
		if (found)
			probes.push(found);
	});

	for (i = 0; i < probes.length; i++) {
		c = backgroundColorOf(probes[i]);
		if (c)
			return c;
	}

	return { r: 255, g: 255, b: 255 };
}

function isDarkBackground(c) {
	return ((c.r * 299 + c.g * 587 + c.b * 114) / 1000) < 128;
}

function applyRuntimeTheme(content) {
	var dark;

	if (!content || !content.classList)
		return;

	dark = isDarkBackground(actualPageBackground(content));
	content.classList.toggle('lan-wake-dark', dark);
	document.documentElement.classList.toggle('lan-wake-dark-page', dark);
	if (document.body)
		document.body.classList.toggle('lan-wake-dark-page', dark);
}

function syncRuntimeTheme(content) {
	applyRuntimeTheme(content);
	window.setTimeout(function() { applyRuntimeTheme(content); }, 0);
	window.setTimeout(function() { applyRuntimeTheme(content); }, 250);
}

function setMainBlur(root, enabled) {
	var nodes;

	if (document.documentElement)
		document.documentElement.classList.toggle('lan-wake-modal-open', !!enabled);
	if (document.body)
		document.body.classList.toggle('lan-wake-modal-open', !!enabled);

	nodes = root && root.querySelectorAll ? root.querySelectorAll('.lan-wake') : document.querySelectorAll('.lan-wake');
	nodes.forEach(function(node) {
		node.classList.toggle('is-modal-blurred', !!enabled);
	});
}

function closeModal(root) {
	ui.hideModal();
	state.modalOpen = false;
	setMainBlur(root, false);
	if (state.modalBlurTimer) {
		window.clearInterval(state.modalBlurTimer);
		state.modalBlurTimer = null;
	}
	if (state.deferredRender && state.modalRoot) {
		state.deferredRender = false;
		renderBody(state.modalRoot);
		startTimers(state.modalRoot);
	}
	state.modalRoot = null;
}

function showBlurModal(root, title, content, cls) {
	state.modalOpen = true;
	state.modalRoot = root;
	setMainBlur(root, true);
	var classes = String(cls || '').split(/\s+/).filter(Boolean);
	ui.showModal.apply(ui, [ title, content ].concat(classes));

	if (state.modalBlurTimer)
		window.clearInterval(state.modalBlurTimer);

	state.modalBlurTimer = window.setInterval(function() {
		if (!document.querySelector('.lw-modal')) {
			state.modalOpen = false;
			setMainBlur(root, false);
			window.clearInterval(state.modalBlurTimer);
			state.modalBlurTimer = null;
			if (state.deferredRender && state.modalRoot) {
				state.deferredRender = false;
				renderBody(state.modalRoot);
				startTimers(state.modalRoot);
			}
			state.modalRoot = null;
		}
		else {
			setMainBlur(root, true);
		}
	}, 250);
}

function renderBackendLoading(root, err) {
	if (state.backendRetry)
		window.clearTimeout(state.backendRetry);

	var message = err && err.message ? err.message : 'rpcd 后端对象暂未加载';
	var content = E('div', { 'class': 'lan-wake' }, [
		E('style', {}, css()),
		E('div', { 'class': 'lw-head' }, [
			E('div', {}, [
				E('h2', {}, '局域网设备唤醒')
			]),
			''
		]),
		E('div', { 'class': 'lw-backend-wait' }, [
			E('h3', {}, '后端正在加载'),
			E('p', {}, '已安装菜单，但 rpcd 还没有注册 lan-wake 对象，页面会自动重试。'),
			E('p', { 'class': 'lw-backend-detail' }, message),
			E('button', {
				'class': 'btn cbi-button-positive',
				click: function() {
					state.backendRetryCount = 0;
					retryBackend(root);
				}
			}, '立即重试')
		])
	]);

	root.innerHTML = '';
	root.appendChild(content);
	syncRuntimeTheme(content);

	if (state.backendRetryCount < 20) {
		state.backendRetry = window.setTimeout(function() {
			retryBackend(root);
		}, 1500);
	}
}

function retryBackend(root) {
	state.backendRetryCount++;
	loadData().then(function(data) {
		if (data.ok) {
			applyLoadedData(data);
			renderBody(root);
			startTimers(root);
		}
		else {
			renderBackendLoading(root, data.error);
		}
	});
}

function updateInlineTimers(root) {
	if (!root)
		return;
	root.querySelectorAll('.lw-inline-timer[data-pending-since]').forEach(function(el) {
		el.textContent = elapsed(el.getAttribute('data-pending-since'));
	});
	root.querySelectorAll('.lw-relative-time[data-ts]').forEach(function(el) {
		el.textContent = fmtTime(el.getAttribute('data-ts'));
	});
}

function startTimers(root) {
	if (state.timer)
		window.clearInterval(state.timer);
	if (state.wakeTimer)
		window.clearInterval(state.wakeTimer);
	if (state.uiTimer)
		window.clearInterval(state.uiTimer);
	state.timer = null;
	state.wakeTimer = null;
	state.uiTimer = null;

	if (!root)
		return;

	if (state.devices.length) {
		state.uiTimer = window.setInterval(function() {
			updateInlineTimers(root);
		}, 1000);
	}

	var hasWaking = state.devices.some(function(d) { return normalizeStatus(d.status) === 'waking'; });
	if (hasWaking) {
		var wakeInterval = parseInt(state.settings.wake_check_interval || '5', 10);
		if (!wakeInterval || wakeInterval < 1)
			wakeInterval = 1;
		state.wakeTimer = window.setInterval(function() {
			refreshStatus(root, null, false);
		}, wakeInterval * 1000);
	}

	if (state.settings.auto_check !== '0') {
		var interval = parseInt(state.settings.check_interval || '300', 10);
		if (!interval || interval < 5)
			interval = 300;
		state.timer = window.setInterval(function() {
			refreshStatus(root, root.querySelector('[data-action="refresh-status"]'));
		}, interval * 1000);
	}
}

function action(btn, promise, root, okMsg) {
	var old = btn.textContent;
	btn.disabled = true;
	btn.classList.add('is-loading');
	btn.textContent = '处理中';
	return promise.then(function(res) {
		apiError(res);
		return reload(root);
	}).catch(function(err) {
		ui.addNotification(null, E('p', err.message || '操作失败'), 'danger');
	}).finally(function() {
		btn.disabled = false;
		btn.classList.remove('is-loading');
		btn.textContent = old;
	});
}

function silentAction(btn, promise, root) {
	var old = btn.textContent;
	btn.disabled = true;
	btn.classList.add('is-loading');
	btn.textContent = '处理中';
	return promise.then(function(res) {
		apiError(res);
		return reload(root);
	}).catch(function(err) {
		ui.addNotification(null, E('p', err.message || '操作失败'), 'danger');
	}).finally(function() {
		btn.disabled = false;
		btn.classList.remove('is-loading');
		btn.textContent = old;
	});
}

function refreshStatus(root, btn) {
	if (state.refreshing)
		return Promise.resolve();

	var old = btn ? btn.textContent : null;
	state.refreshing = true;
	if (btn) {
		btn.disabled = true;
		btn.classList.add('is-loading');
		btn.textContent = '刷新中';
	}

	return callCheckAll().then(function(res) {
		apiError(res);
		state.refreshing = false;
		return reload(root);
	}).catch(function(err) {
		ui.addNotification(null, E('p', err.message || '刷新失败'), 'danger');
	}).finally(function() {
		state.refreshing = false;
		if (btn) {
			btn.disabled = false;
			btn.classList.remove('is-loading');
			btn.textContent = old || '刷新状态';
		}
	});
}

function statCard(label, value, cls, icon, unit, hint) {
	var suffix = hint || unit || '台';
	return E('div', { 'class': 'lw-stat ' + cls }, [
		E('div', { 'class': 'lw-stat-icon' }, typeof icon === 'string' ? E('span', { 'class': 'lw-stat-symbol' }, icon) : icon),
		E('div', {}, [
			E('div', { 'class': 'lw-stat-label' }, label),
			E('div', { 'class': 'lw-stat-value' }, [ String(value), E('small', {}, ' ' + suffix) ])
		])
	]);
}

function totalDevicesIcon() {
	return E('span', { 'class': 'lw-network-icon', 'aria-hidden': 'true' });
}

function wakingDevicesIcon() {
	return E('span', { 'class': 'lw-wake-stat-icon', 'aria-hidden': 'true' });
}

function cardActions(d, root) {
	var st = normalizeStatus(d.status);
	var buttons = [];
	var wakeBtnClass = 'btn';
	if (st === 'waking')
		wakeBtnClass += ' lw-wake-btn-waking';
	else if (st !== 'online')
		wakeBtnClass += ' lw-wake-btn';
	buttons.push(E('button', { 'class': wakeBtnClass, click: function(ev) {
		action(ev.currentTarget, callWake({ id: d.id }), root, '唤醒指令已发送');
	}}, '唤醒'));
	if (st === 'unknown')
		buttons.push(E('button', { 'class': 'btn', click: function(ev) {
			action(ev.currentTarget, callCheck({ id: d.id }), root, '检测完成');
		}}, '重新检测'));
	buttons.push(E('button', { 'class': 'btn', click: function() { showDeviceModal(d, root); } }, '编辑'));
	buttons.push(E('button', { 'class': 'btn', click: function(ev) {
		if (confirm('确认删除设备 "' + d.name + '"？此操作不可恢复。'))
			action(ev.currentTarget, callDelete({ id: d.id }), root, '设备已删除');
	}}, '删除'));
	return buttons;
}

function scheduleBadgeFor(d, root) {
	var list = schedulesForDevice(d.id);
	if (!list.length)
		return '';
	var next = null;
	list.forEach(function(s) {
		if (s.enabled === '0')
			return;
		var run = nextRunOf(s);
		if (run && (!next || run < next))
			next = run;
	});
	var active = list.filter(function(s) { return s.enabled !== '0'; }).length;
	return E('div', {
		'class': 'lw-sched-badge',
		'title': '查看该设备的定时任务',
		click: function(ev) {
			ev.stopPropagation();
			state.tab = 'schedules';
			state.scheduleDevice = d.id;
			state.scheduleFilter = '';
			state.scheduleQuery = '';
			state.scheduleQueryDraft = '';
			renderBody(root);
		}
	}, [
		E('span', { 'class': 'lw-sched-badge-icon' }, '⏰'),
		E('span', {}, active + ' 条定时'),
		next ? E('span', { 'class': 'lw-sched-badge-next' }, '下次 ' + fmtScheduleTime(next)) : E('span', { 'class': 'lw-sched-badge-next' }, '已全部暂停')
	]);
}

function deviceCard(d, root) {
	var st = normalizeStatus(d.status);
	var meta = statusMeta[st];
	return E('div', {
		'class': 'lw-card st-' + meta.cls + (enabled(d) ? '' : ' is-disabled'),
		'draggable': 'true',
		'data-device-id': d.id,
		dragstart: function(ev) {
			state.draggingId = d.id;
			ev.currentTarget.classList.add('is-dragging');
			if (ev.dataTransfer) {
				ev.dataTransfer.effectAllowed = 'move';
				ev.dataTransfer.setData('text/plain', d.id);
			}
		},
		dragend: function(ev) {
			ev.currentTarget.classList.remove('is-dragging');
			state.draggingId = null;
			clearDropTargets(root);
		},
		dragover: function(ev) {
			if (!state.draggingId || state.draggingId === d.id)
				return;
			ev.preventDefault();
			clearDropTargets(root);
			ev.currentTarget.classList.add('is-drop-target');
			if (ev.dataTransfer)
				ev.dataTransfer.dropEffect = 'move';
		},
		drop: function(ev) {
			if (!state.draggingId || state.draggingId === d.id)
				return;
			ev.preventDefault();
			var rect = ev.currentTarget.getBoundingClientRect();
			var after = ev.clientY > rect.top + rect.height / 2 || ev.clientX > rect.left + rect.width / 2;
			var dragId = state.draggingId;
			state.draggingId = null;
			clearDropTargets(root);
			reorderVisibleDevices(dragId, d.id, after, root);
		}
	}, [
		E('div', { 'class': 'lw-card-head' }, [
			E('span', { 'class': 'lw-status-dot ' + meta.cls }),
			E('span', { 'class': 'lw-status-text' }, [
				meta.text,
				st === 'waking' ? E('span', { 'class': 'lw-inline-timer', 'data-pending-since': d.pending_since || '' }, elapsed(d.pending_since)) : ''
			]),
			schedulesForDevice(d.id).length ? scheduleAlarmIcon() : '',
			E('span', { 'class': 'lw-device-icon ' + meta.cls }, renderIcon(d.icon))
		]),
		E('div', { 'class': 'lw-name' }, d.name || '未命名设备'),
		E('div', { 'class': 'lw-addr' }, [
			E('div', {}, d.ip || '-'),
			E('div', {}, d.mac || '-')
		]),
			scheduleBadgeFor(d, root),
		E('div', { 'class': 'lw-meta' }, [
			E('span', {}, '最近在线'),
			E('b', { 'class': 'lw-relative-time', 'data-ts': d.last_seen_at || '0' }, fmtTime(d.last_seen_at)),
			E('span', {}, '最后检测'),
			E('b', { 'class': 'lw-relative-time', 'data-ts': d.last_checked_at || '0' }, fmtTime(d.last_checked_at))
		]),
		E('div', { 'class': 'lw-actions' }, cardActions(d, root))
	]);
}

function listView(devices, root) {
	var heads = [
		[ '状态', 'status' ],
		[ '设备', 'device' ],
		[ 'IP', 'ip' ],
		[ 'MAC', 'mac' ],
		[ '最近在线', 'seen' ],
		[ '操作', 'actions' ]
	];
	var rows = [
		E('div', { 'class': 'lw-row lw-row-head' }, heads.map(function(h) {
			return E('div', { 'class': 'lw-list-head lw-list-' + h[1] }, h[0]);
		}))
	];

	devices.forEach(function(d) {
		var st = normalizeStatus(d.status), meta = statusMeta[st];
		rows.push(E('div', { 'class': 'lw-row' }, [
			E('div', { 'class': 'lw-list-status' }, [ E('span', { 'class': 'lw-status-dot ' + meta.cls }), meta.text ]),
			E('div', { 'class': 'lw-list-device' }, d.name),
			E('div', { 'class': 'lw-list-ip' }, d.ip || '-'),
			E('div', { 'class': 'lw-list-mac' }, d.mac || '-'),
			E('div', { 'class': 'lw-list-seen lw-relative-time', 'data-ts': d.last_seen_at || '0' }, fmtTime(d.last_seen_at)),
			E('div', { 'class': 'lw-list-actions lw-actions' }, cardActions(d, root))
		]));
	});

	return E('div', { 'class': 'lw-table' }, rows);
}

function dependencyBanner() {
	if (state.deps.wol)
		return '';
	return E('div', { 'class': 'lw-alert' }, '未检测到 etherwake 或 wakeonlan，唤醒功能不可用。请安装依赖后刷新页面。');
}

function filterBar(root) {
	var currentStatus = statusMeta[state.status] ? state.status : '';
	var refreshAttrs = {
		'class': 'btn cbi-button-positive',
		'data-action': 'refresh-status',
		click: function(ev) { refreshStatus(root, ev.currentTarget); }
	};
	if (state.refreshing)
		refreshAttrs.disabled = 'disabled';
	var statusSelect = E('select', { change: function(ev) {
		state.status = ev.target.value || '';
		renderBody(root);
	} }, [
		E('option', { value: '' }, '全部设备'),
		E('option', { value: 'online' }, '在线'),
		E('option', { value: 'offline' }, '离线'),
		E('option', { value: 'unknown' }, '未知'),
		E('option', { value: 'waking' }, '唤醒中'),
		E('option', { value: 'unchecked' }, '未检测')
	]);
	statusSelect.value = currentStatus;

	return E('div', { 'class': 'lw-filters' }, [
		E('button', { 'class': 'lw-view-btn ' + (state.view === 'card' ? 'active' : ''), title: '卡片视图', 'aria-label': '卡片视图', click: function() { state.view = 'card'; renderBody(root); } }, E('span', { 'class': 'lw-grid-icon' })),
		E('button', { 'class': 'lw-view-btn ' + (state.view === 'list' ? 'active' : ''), title: '列表视图', 'aria-label': '列表视图', click: function() { state.view = 'list'; renderBody(root); } }, '☰'),
		statusSelect,
		E('input', {
			placeholder: '搜索设备名称、IP 或 MAC 地址',
			value: state.queryDraft || state.query,
			input: function(ev) {
				state.queryDraft = ev.target.value;
				if (state.searchTimer)
					window.clearTimeout(state.searchTimer);
				state.searchTimer = window.setTimeout(function() {
					if (state.query === state.queryDraft)
						return;
					state.query = state.queryDraft;
					renderBody(root);
				}, 1000);
			}
		}),
		E('div', { 'class': 'lw-toolbar-actions' }, [
			E('button', { 'class': 'btn cbi-button-positive', click: function() { showDeviceModal(null, root); } }, '添加设备'),
			E('button', refreshAttrs, state.refreshing ? '刷新中' : '刷新状态'),
			E('button', { 'class': 'btn cbi-button-positive', click: function() { showSettingsModal(root); } }, '设置')
		])
	]);
}

function formTabs(enabledValue, bootAutoCheck, wakeAutoCheck, broadcastWol) {
	return E('div', { 'class': 'lw-tabs-bar' }, [
		E('div', { 'class': 'lw-tabs' }, [
			E('button', { 'class': 'active', 'data-tab': 'base' }, '基本信息'),
			E('button', { 'data-tab': 'advanced' }, '高级设置')
		]),
		E('div', { 'class': 'lw-device-toggles' }, [
			E('label', { 'class': 'lw-enable-inline' }, [
				E('span', {}, '启用设备'),
				checkboxInput('enabled', enabledValue === '1' || enabledValue === true)
			]),
			E('label', { 'class': 'lw-enable-inline' }, [
				E('span', {}, '开机后自动检测'),
				checkboxInput('boot_auto_check', bootAutoCheck !== '0')
			]),
			E('label', { 'class': 'lw-enable-inline' }, [
				E('span', {}, '唤醒后自动检测'),
				checkboxInput('wake_auto_check', wakeAutoCheck !== '0')
			]),
			E('label', {
				'class': 'lw-enable-inline',
				'title': '通过广播地址发送 WOL 唤醒包，适用于旁路由、桥接网络或普通唤醒失败的设备。'
			}, [
				E('span', {}, '发送到广播地址'),
				checkboxInput('broadcast_wol', broadcastWol === '1' || broadcastWol === true)
			])
		])
	]);
}

function deviceScheduleSummary(d, root) {
	var list = d.id ? schedulesForDevice(d.id) : [];
	var next = null;
	list.forEach(function(s) {
		if (s.enabled === '0')
			return;
		var run = nextRunOf(s);
		if (run && (!next || run < next))
			next = run;
	});
	var text = '尚未设置定时任务';
	if (list.length)
		text = '共 ' + list.length + ' 条任务' + (next ? ' · 下次 ' + fmtScheduleTime(next) : ' · 当前没有待执行计划');

	var manage = E('button', {
		'class': 'btn lw-summary-btn',
		click: function() {
			if (!d.id)
				return;
			state.tab = 'schedules';
			state.scheduleDevice = d.id;
			state.scheduleFilter = '';
			state.scheduleQuery = '';
			closeModal(root);
			renderBody(root);
		}
	}, d.id ? '管理定时任务' : '保存后可添加');
	if (!d.id)
		manage.disabled = 'disabled';

	return E('div', { 'class': 'lw-field lw-wide lw-sched-summary-field' }, [
		E('span', {}, '定时任务'),
		E('div', { 'class': 'lw-sched-summary' }, [
			E('div', { 'class': 'lw-sched-summary-text' }, text),
			manage
		])
	]);
}

function submitDeviceForm(body, d, root, btn) {
	var payload = getFormData(body);
	if (d.id)
		payload.id = d.id;
	var err = validateDevice(payload);
	if (err) {
		ui.addNotification(null, E('p', err), 'danger');
		return;
	}
	return action(btn, d.id ? callUpdate(payload) : callAdd(payload), root, d.id ? '设备已更新' : '设备已添加').then(function() {
		closeModal(root);
	});
}

function showDeviceModal(device, root) {
	var d = device || {};
	if (!device) {
		d.broadcast_wol = '0';
	}
	var iconValue = d.icon || 'pc';
	var body = E('div', { 'class': 'lw-modal-form' }, [
		formTabs(d.enabled !== '0', d.boot_auto_check, d.wake_auto_check, d.broadcast_wol),
		E('div', { 'class': 'lw-tab-panel active', 'data-panel': 'base' }, [
			E('div', { 'class': 'lw-scan-slot lw-wide' }),
			field('name', '设备名称 *', d.name, 'text', '例如：服务器'),
			field('mac', 'MAC 地址 *', d.mac, 'text', '例如：00:11:32:AA:BB:CC'),
			field('ip', 'IP 地址', d.ip, 'text', '例如：192.168.1.100'),
			field('broadcast', '广播地址', d.broadcast || state.settings.default_broadcast, 'text', '例如：192.168.1.255'),
			selectField('icon', '设备类型', iconValue, [
				[ 'nas', 'NAS' ], [ 'router', '路由器' ], [ 'server', '服务器' ], [ 'vm', '虚拟机' ],
				[ 'laptop', '笔记本' ], [ 'pc', '台式电脑' ], [ 'mini', '迷你主机' ], [ 'game', '游戏主机' ],
				[ 'television', '电视设备' ], [ 'smart_home', '智能家居' ], [ 'devboard', '开发板' ], [ 'other', '其他' ]
			]),
			E('div', { 'class': 'lw-icon-schedule-row lw-icon-only' }, [
				iconPreviewField(iconValue)
			]),
			deviceScheduleSummary(d, root),
			textareaField('note', '备注', d.note, '可选，添加设备备注信息')
		]),
		E('div', { 'class': 'lw-tab-panel', 'data-panel': 'advanced' }, [
			field('port', 'WOL 端口', d.port || state.settings.default_port || '9', 'number'),
			field('check_interval', '检测间隔（秒）', d.check_interval || state.settings.check_interval || '300', 'number'),
			field('unknown_time', '未知状态时间（秒）', d.unknown_time || state.settings.unknown_time || '300', 'number'),
			field('offline_time', '离线判定时间（秒）', d.offline_time || state.settings.offline_time || '300', 'number')
		])
	]);

	var scanSlot = body.querySelector('.lw-scan-slot');
	if (scanSlot)
		scanSlot.appendChild(scanPanel(body));

	var ipInput = body.querySelector('[name="ip"]');
	var broadcastInput = body.querySelector('[name="broadcast"]');
	var iconSelect = body.querySelector('[name="icon"]');
	var iconPreview = body.querySelector('.lw-icon-preview-symbol');
	if (iconSelect && iconPreview) {
		iconSelect.addEventListener('change', function() {
			iconPreview.innerHTML = '';
			iconPreview.appendChild(renderIcon(iconSelect.value));
		});
	}
	if (ipInput && broadcastInput) {
		broadcastInput.setAttribute('data-auto-broadcast', d.broadcast ? '0' : '1');
		ipInput.addEventListener('input', function() {
			var broadcast = broadcastFromIp(ipInput.value.trim());
			if (broadcast && (!broadcastInput.value || broadcastInput.getAttribute('data-auto-broadcast') === '1')) {
				broadcastInput.value = broadcast;
				broadcastInput.setAttribute('data-auto-broadcast', '1');
			}
		});
		broadcastInput.addEventListener('input', function() {
			broadcastInput.setAttribute('data-auto-broadcast', '0');
		});
	}

	body.addEventListener('click', function(ev) {
		if (!ev.target.matches('.lw-tabs button'))
			return;
		var tab = ev.target.getAttribute('data-tab');
		body.querySelectorAll('.lw-tabs button').forEach(function(b) { b.classList.toggle('active', b === ev.target); });
		body.querySelectorAll('.lw-tab-panel').forEach(function(p) { p.classList.toggle('active', p.getAttribute('data-panel') === tab); });
	});

	showBlurModal(root, d.id ? '编辑设备' : '添加设备', [
		body,
		E('div', { 'class': 'right lw-modal-actions' }, [
			E('button', { 'class': 'btn', click: function() { closeModal(root); } }, '取消'),
			E('button', { 'class': 'btn cbi-button-positive', click: function(ev) {
				submitDeviceForm(body, d, root, ev.currentTarget);
			}}, '保存')
		])
	], 'lw-modal');
}

function showSettingsModal(root) {
	var s = state.settings || {};
	var autoCheckToggle = E('label', { 'class': 'lw-settings-auto-check' }, [
		E('span', {}, '启用定时检测'),
		checkboxInput('auto_check', s.auto_check !== '0')
	]);
	var macCheckToggle = E('label', { 'class': 'lw-settings-auto-check' }, [
		E('span', {}, '校验设备 MAC（防止 IP 冲突误判在线）'),
		checkboxInput('verify_mac', s.verify_mac !== '0')
	]);
	var body = E('div', { 'class': 'lw-modal-form' }, [
		autoCheckToggle,
		macCheckToggle,
		field('interface', '默认接口', s.interface || 'br-lan', 'text'),
		field('default_broadcast', '默认广播地址', s.default_broadcast || '192.168.1.255', 'text'),
		field('default_port', '默认 WOL 端口', s.default_port || '9', 'number'),
		field('check_interval', '检测间隔（秒）', s.check_interval || '300', 'number'),
		field('unknown_time', '未知状态时间（秒）', s.unknown_time || '300', 'number'),
		field('offline_time', '离线判定时间（秒）', s.offline_time || '300', 'number'),
		field('wake_check_interval', '唤醒后检测间隔（秒）', s.wake_check_interval || '5', 'number'),
		field('wake_timeout', '唤醒等待超时（秒）', s.wake_timeout || '300', 'number'),
		selectField('schedule_master', '定时任务总开关', s.schedule_master !== '0' ? '1' : '0', [ [ '1', '启用' ], [ '0', '停用' ] ]),
		field('catchup_window', '补跑窗口（分钟）', s.catchup_window || '30', 'number'),
		field('schedule_log_size', '执行记录保留条数', s.schedule_log_size || '50', 'number')
	]);
	showBlurModal(root, '设置', [
		body,
		E('div', { 'class': 'right lw-modal-actions' }, [
			E('button', { 'class': 'btn', click: function() { closeModal(root); } }, '取消'),
			E('button', { 'class': 'btn cbi-button-positive', click: function(ev) {
				action(ev.currentTarget, callUpdateSettings(getFormData(body)), root, '设置已保存').then(function() {
					closeModal(root);
				});
			}}, '保存')
		])
	], 'lw-modal');
}

function headerTabs(root) {
	function tabBtn(key, label, count) {
		return E('button', {
			'class': 'lw-page-tab' + (state.tab === key ? ' active' : ''),
			click: function() {
				if (state.tab === key)
					return;
				state.tab = key;
				renderBody(root);
			}
		}, [
			E('span', {}, label),
			E('span', { 'class': 'lw-page-tab-count' }, String(count))
		]);
	}
	return E('div', { 'class': 'lw-head' }, [
		E('div', { 'class': 'lw-head-row' }, [
			E('h2', {}, '局域网设备唤醒'),
			E('div', { 'class': 'lw-page-tabs' }, [
				tabBtn('devices', '设备管理', state.devices.length),
				tabBtn('schedules', '定时任务', state.schedules.length),
				tabBtn('logs', '执行日志', state.logLines.length)
			])
		])
	]);
}

function deviceSection(root) {
	var c = counts();
	var list = filteredDevices();
	return E('div', {}, [
		filterBar(root),
		E('div', { 'class': 'lw-stats' }, [
			statCard('设备总数', c.total, 'blue', totalDevicesIcon()),
			statCard('在线设备', c.online, 'green', '✓'),
			statCard('离线设备', c.offline, 'red', '✕'),
			statCard('正在唤醒', c.waking, 'orange', wakingDevicesIcon()),
			statCard('未知状态', c.unknown, 'gray', '?')
		]),
		list.length ? (state.view === 'list' ? listView(list, root) : E('div', { 'class': 'lw-grid', dragover: function(ev) { ev.preventDefault(); } }, list.map(function(d) { return deviceCard(d, root); }))) :
			E('div', { 'class': 'lw-empty' }, [
				E('h3', {}, '暂无设备'),
				E('p', {}, '添加第一台设备后即可开始远程唤醒和状态管理。'),
				E('button', { 'class': 'btn cbi-button-positive', click: function() { showDeviceModal(null, root); } }, '添加设备')
			])
	]);
}

function aboutSection(scheduleView) {
	var secondLine = E('div', {}, [
		E('span', { 'class': 'lw-about-label' }, '问题反馈：'),
		E('span', { 'class': 'lw-about-linklike' }, 'admin@chenyu.cc')
	]);
	if (scheduleView)
		secondLine = E('div', {}, '定时服务：cron 心跳运行中 · 补跑窗口 ' + (state.settings.catchup_window || '30') + ' 分钟 · 日志保留 ' + (state.settings.schedule_log_size || '50') + ' 条');
	return E('div', { 'class': 'lw-about' }, [
		E('div', { 'class': 'lw-about-title' }, [
			E('span', { 'class': 'lw-info-icon' }, 'i'),
			'关于插件'
		]),
		E('div', { 'class': 'lw-about-body' }, [
			E('div', { 'class': 'lw-about-left' }, [
				E('div', {}, [
					E('span', { 'class': 'lw-about-label' }, '项目地址：'),
					E('a', { href: 'https://github.com/adminchenyu/LAN-Wake', target: '_blank', rel: 'noopener noreferrer' }, 'https://github.com/adminchenyu/LAN-Wake')
				]),
				secondLine
			]),
			E('div', { 'class': 'lw-about-right' }, [
				'Copyright ',
				E('span', { 'class': 'lw-copy-mark' }, '©'),
				' 2026 chenyu. All Rights Reserved.'
			])
		])
	]);
}

function scheduleStatusView(s) {
	if (s.enabled === '0')
		return { cls: 'paused', text: '已暂停' };
	if (s.last_result === 'pending')
		return { cls: 'pending', text: '唤醒中' };
	if (s.last_result === 'skipped')
		return { cls: 'skipped', text: '在线跳过' };
	if (s.last_result === 'failed')
		return { cls: 'failed', text: '上次失败' };
	if (s.mode === 'once' && !nextRunOf(s))
		return { cls: 'done', text: '已完成' };
	if (s.last_result === 'success')
		return { cls: 'success', text: '上次成功' };
	return { cls: 'waiting', text: '待执行' };
}

function scheduleRow(s, root) {
	var dev = deviceById(s.device);
	var chip = scheduleChip(s);
	var last = scheduleLastView(s);
	var next = s.enabled === '0' ? null : nextRunOf(s);
	var rowCls = 'lw-task' + (s.enabled === '0' ? ' is-paused' : '') + (s.mode === 'once' ? ' is-once' : ' is-online');
	var toggle = E('input', {
		type: 'checkbox',
		checked: s.enabled !== '0',
		change: function(ev) {
			action(ev.currentTarget, callToggleSchedule({ id: s.id, enabled: ev.currentTarget.checked ? '1' : '0' }), root, '任务状态已更新');
		}
	});
	return E('article', { 'class': rowCls }, [
		E('div', { 'class': 'lw-task-time' }, [
			E('b', {}, s.time || '--:--'),
			E('span', {}, chip.text)
		]),
		E('div', { 'class': 'lw-task-main' }, [
			E('div', { 'class': 'lw-task-title' }, [
				E('span', { 'class': 'lw-task-ico' + (s.enabled === '0' ? '' : (s.mode === 'once' ? ' once' : ' online')) }, renderIcon(dev && dev.icon ? dev.icon : 'pc')),
				E('span', { 'class': 'lw-task-name' }, s.name || '未命名任务'),
				E('span', { 'class': 'lw-sched-chip ' + chip.cls }, chip.text)
			]),
			E('div', { 'class': 'lw-task-sub' }, dev ? [ dev.name, dev.ip, dev.mac ].filter(function(v) { return v; }).join(' · ') : '设备已删除'),
			E('div', { 'class': 'lw-task-rule' }, scheduleRuleDetail(s))
		]),
		E('div', { 'class': 'lw-task-next' }, [
			E('span', { 'class': 'lw-task-lbl' }, '下次执行'),
			E('b', {}, next ? fmtScheduleTime(next) : (s.enabled === '0' ? '已暂停' : '无后续计划')),
			E('span', { 'class': 'lw-task-hint' }, next ? fmtRelativeMinutes(next) : '')
		]),
		E('div', { 'class': 'lw-task-last lw-task-last-link', 'title': '查看执行记录', click: function() { showLogsModal(s, root); } }, [
			E('span', { 'class': 'lw-task-lbl' }, '上次结果'),
			E('span', { 'class': 'lw-task-pill ' + last.cls }, [ E('i', { 'class': 'lw-task-dot' }), last.text ]),
			E('span', { 'class': 'lw-task-hint' }, s.last_run_at ? fmtLastRun(s.last_run_at) : '尚无执行记录')
		]),
		E('label', { 'class': 'lw-switch lw-task-switch', 'title': s.enabled === '0' ? '已暂停，点击启用' : '已启用，点击暂停' }, [ toggle, E('span', { 'class': 'lw-switch-ui' }) ]),
		E('div', { 'class': 'lw-task-actions' }, [
			E('button', { 'class': 'btn lw-wake-btn', click: function(ev) { action(ev.currentTarget, callRunSchedule({ id: s.id }), root, '唤醒指令已发送'); } }, '立即唤醒'),
			E('button', { 'class': 'btn', click: function() { showScheduleModal(s, root); } }, '编辑'),
			E('button', { 'class': 'btn lw-sched-del', click: function(ev) {
				if (!window.confirm('删除任务「' + (s.name || '') + '」？此操作不可撤销。'))
					return;
				action(ev.currentTarget, callDeleteSchedule({ id: s.id }), root, '任务已删除');
			} }, '删除')
		])
	]);
}

function scheduleSection(root) {
	var all = state.schedules;
	var now = new Date();
	var today = all.filter(function(s) {
		if (s.enabled === '0')
			return false;
		var next = nextRunOf(s);
		if (!next)
			return false;
		return next.getFullYear() === now.getFullYear() && next.getMonth() === now.getMonth() && next.getDate() === now.getDate();
	}).length;
	var enabledCount = all.filter(function(s) { return s.enabled !== '0'; }).length;
	var failedCount = all.filter(function(s) {
		if (s.last_result !== 'failed')
			return false;
		var ts = parseInt(s.last_run_at, 10);
		return !isNaN(ts) && (Date.now() / 1000 - ts) <= 7 * 86400;
	}).length;
	var nextView = nextScheduleView();
	var list = filteredSchedules();
	var groups = {};
	list.forEach(function(s) {
		var g = scheduleGroup(s);
		if (!groups[g.key])
			groups[g.key] = { meta: g, items: [] };
		groups[g.key].items.push(s);
	});
	var ordered = Object.keys(groups).map(function(k) { return groups[k]; }).sort(function(a, b) { return a.meta.order - b.meta.order; });
	ordered.forEach(function(g) {
		if (g.meta.key !== 'week')
			return;
		var dates = g.items.map(function(s) { return nextRunOf(s); }).filter(function(d) { return !!d; }).map(function(d) {
			return { time: d.getTime(), label: (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日' };
		}).sort(function(a, b) { return a.time - b.time; });
		if (!dates.length)
			return;
		g.meta.sub = dates.length === 1 ? dates[0].label : dates[0].label + ' – ' + dates[dates.length - 1].label;
	});

	var searchInput = E('input', {
		type: 'search',
		placeholder: '搜索任务名称、设备或 IP',
		value: state.scheduleQueryDraft || '',
		input: function(ev) {
			var v = ev.target.value;
			state.scheduleQueryDraft = v;
			clearTimeout(state.scheduleSearchTimer);
			state.scheduleSearchTimer = setTimeout(function() {
				state.scheduleQuery = state.scheduleQueryDraft;
				renderBody(root);
			}, 260);
		}
	});
	var filterSelect = E('select', {
		change: function(ev) { state.scheduleFilter = ev.target.value; renderBody(root); }
	}, [
		E('option', { value: '', selected: !state.scheduleFilter }, '全部任务'),
		E('option', { value: 'enabled', selected: state.scheduleFilter === 'enabled' }, '已启用'),
		E('option', { value: 'paused', selected: state.scheduleFilter === 'paused' }, '已暂停'),
		E('option', { value: 'once', selected: state.scheduleFilter === 'once' }, '仅一次')
	]);

	var toolbar = E('div', { 'class': 'lw-sched-toolbar' }, [
		E('div', { 'class': 'lw-sched-search' }, [ E('span', { 'class': 'lw-sched-search-icon' }, '⌕'), searchInput ]),
		filterSelect,
		E('div', { 'class': 'lw-sched-toolbar-actions' }, [
			E('button', { 'class': 'btn cbi-button-positive', click: function() { showScheduleModal(null, root); } }, '+ 新建定时任务'),
			E('button', { 'class': 'btn', click: function() { showLogsModal(null, root); } }, '执行记录'),
			E('button', { 'class': 'btn', click: function() { showSettingsModal(root); } }, '设置')
		])
	]);

	var stats = E('div', { 'class': 'lw-stats lw-sched-stats' }, [
		statCard('定时任务', all.length, 'blue', statIcon('calendar'), '个'),
		statCard('已启用', enabledCount, 'green', statIcon('check'), '个'),
		statCard('今日待执行', today, 'orange', statIcon('clock'), '个'),
		statCard('近 7 天失败', failedCount, 'red', statIcon('cross'), '次'),
		statCard('下次执行', nextView.text, 'purple', statIcon('bolt'), '', nextView.hint)
	]);

	var groupsEl = ordered.map(function(g) {
		return E('div', { 'class': 'lw-sched-group' }, [
			E('div', { 'class': 'lw-sched-group-head' }, [
				E('div', {}, [
					E('span', { 'class': 'lw-sched-group-title' }, g.meta.title),
					g.meta.sub ? E('span', { 'class': 'lw-sched-group-sub' }, g.meta.sub) : ''
				]),
				E('span', { 'class': 'lw-sched-group-count' }, g.items.length + ' 个任务')
			]),
			E('div', { 'class': 'lw-task-list' }, g.items.map(function(s) { return scheduleRow(s, root); }))
		]);
	});

	var bodyEl = list.length ? E('div', { 'class': 'lw-sched-groups' }, groupsEl) : E('div', { 'class': 'lw-sched-empty' }, [
		E('div', { 'class': 'lw-sched-empty-icon' }, '⏰'),
		E('h3', {}, state.schedules.length ? '没有符合条件的任务' : '还没有定时任务'),
		E('p', {}, state.schedules.length ? '换个搜索条件或设备筛选试试。' : '按计划自动唤醒 NAS、服务器或办公电脑，支持一次、每天、工作日和自定义星期。'),
		state.schedules.length ? '' : E('button', { 'class': 'btn cbi-button-positive', click: function() { showScheduleModal(null, root); } }, '创建第一条任务')
	]);

	return E('div', { 'class': 'lw-sched-page' }, [
		toolbar,
		stats,
		bodyEl
	]);
}

function logViewItems() {
	return (state.logLines || []).map(function(it) {
		var parts = String(it.line || '').split('\t');
		return {
			time: it.time || parts[0] || '',
			level: String(it.level || parts[1] || 'info').toLowerCase(),
			task: it.task || parts[2] || '',
			message: it.message || parts.slice(3).join(' ') || ''
		};
	}).reverse();
}

function logDiagCard(label, value, tone) {
	return E('div', { 'class': 'lw-log-card ' + (tone || '') }, [
		E('div', { 'class': 'lw-log-card-label' }, label),
		E('div', { 'class': 'lw-log-card-value' }, value)
	]);
}

function logSection(root) {
	var st = state.logStatus || {};
	var all = logViewItems();
	var filter = state.logFilter || 'all';
	var query = (state.logQuery || '').toLowerCase();
	var shown = all.filter(function(it) {
		if (filter !== 'all' && it.level !== filter && !(filter === 'fail' && it.level === 'error'))
			return false;
		return !query || (it.task + ' ' + it.message).toLowerCase().indexOf(query) >= 0;
	});
	var levels = [
		[ 'all', '全部日志' ], [ 'wake', '唤醒记录' ], [ 'ok', '成功' ],
		[ 'fail', '失败' ], [ 'skip', '跳过' ], [ 'retry', '重试' ], [ 'warn', '警告' ]
	];
	var levelSelect = E('select', {
		change: function(ev) { state.logFilter = ev.target.value; renderBody(root); }
	}, levels.map(function(item) {
		return E('option', { value: item[0], selected: filter === item[0] }, item[1]);
	}));
	var searchInput = E('input', {
		type: 'search',
		placeholder: '搜索任务 ID 或日志内容',
		value: state.logQuery || '',
		input: function(ev) { state.logQuery = ev.target.value; renderBody(root); }
	});
	var refreshBtn = E('button', {
		'class': 'btn',
		click: function(ev) { ev.currentTarget.disabled = true; reload(root); }
	}, '刷新日志');

	var diag = E('div', { 'class': 'lw-log-diag' }, [
		logDiagCard('路由时间', st.router_time || '未知', 'neutral'),
		logDiagCard('定时任务总开关', st.master === '1' ? '已开启' : '已关闭', st.master === '1' ? 'ok' : 'bad'),
		logDiagCard('cron 心跳', st.cron ? '已安装' : '未安装', st.cron ? 'ok' : 'bad'),
		logDiagCard('调度脚本', st.scheduler_ok ? '就绪' : '缺失', st.scheduler_ok ? 'ok' : 'bad'),
		logDiagCard('在线检测脚本', st.online_check_ok ? '就绪' : '缺失', st.online_check_ok ? 'ok' : 'bad'),
		logDiagCard('日志文件', st.log_file || '/tmp/lan-wake/schedule.log', 'neutral')
	]);

	var tasks = st.tasks || [];
	var taskRows = tasks.length ? tasks.map(function(t) {
		var scheduled = state.schedules.filter(function(x) { return x.id === t.id; })[0];
		return E('div', { 'class': 'lw-log-task-row' }, [
			E('span', {}, scheduled ? scheduled.name : (t.name || t.id)),
			E('span', {}, t.time || '--:--'),
			E('span', {}, t.enabled === '0' ? '已停用' : '已启用'),
			E('span', {}, t.last_result || '未执行'),
			E('span', {}, t.last_run_key || '—'),
			E('span', {}, t.last_message || '')
		]);
	}) : [ E('div', { 'class': 'lw-log-task-row lw-log-task-empty' }, '暂无定时任务') ];
	var taskTable = E('div', { 'class': 'lw-log-task-table' }, [
		E('div', { 'class': 'lw-log-task-head' }, [
			E('span', {}, '任务'), E('span', {}, '时间'), E('span', {}, '状态'),
			E('span', {}, '上次结果'), E('span', {}, '执行键'), E('span', {}, '说明')
		])
	].concat(taskRows));

	var rows = shown.length ? shown.map(function(it) {
		var level = it.level || 'info';
		return E('div', { 'class': 'lw-log-line lw-log-' + level }, [
			E('span', { 'class': 'lw-log-time' }, it.time),
			E('span', { 'class': 'lw-log-level' }, level),
			E('span', { 'class': 'lw-log-task' }, it.task || '—'),
			E('span', { 'class': 'lw-log-msg' }, it.message || it.line || '')
		]);
	}) : [ E('div', { 'class': 'lw-log-empty' }, [
		E('h3', {}, '没有匹配的日志'),
		E('p', {}, '若任务到点未执行，请检查上方 cron 心跳与总开关；也可点击刷新重新读取。')
	]) ];
	var logTable = E('div', { 'class': 'lw-log-table' }, [
		E('div', { 'class': 'lw-log-head' }, [
			E('span', {}, '时间'), E('span', {}, '级别'), E('span', {}, '任务 ID'), E('span', {}, '内容')
		])
	].concat(rows));

	return E('div', { 'class': 'lw-log-page' }, [
		diag,
		E('h3', { 'class': 'lw-log-title' }, '任务执行摘要'),
		taskTable,
		E('h3', { 'class': 'lw-log-title' }, '全部执行日志 · 最近 ' + all.length + ' 条'),
		E('div', { 'class': 'lw-log-toolbar' }, [
			levelSelect,
			searchInput,
			E('span', { 'class': 'lw-log-count' }, '显示 ' + shown.length + ' / ' + all.length + ' 条'),
			refreshBtn
		]),
		logTable,
		E('p', { 'class': 'lw-log-hint' }, '日志仅显示插件保留的最近记录；可在设置中调高「执行记录保留条数」以保留更多历史。')
	]);
}

function scheduleValidate(p) {
	if (!p.device)
		return '请选择目标设备';
	if (!p.name)
		return '请填写任务名称';
	if (!/^[0-9]{1,2}:[0-9]{2}$/.test(p.time || ''))
		return '请选择有效的执行时间';
	if (p.mode === 'once' && !p.date)
		return '一次性任务必须选择执行日期';
	if (p.mode === 'repeat' && p.repeat === 'custom' && !p.days)
		return '请至少选择一个星期';
	if (p.start_date && p.end_date && p.end_date < p.start_date)
		return '生效结束日期不能早于开始日期';
	return null;
}

function submitScheduleForm(body, s, root, btn) {
	var f = getFormData(body);
	var payload = {
		id: s.id || '',
		device: f.device,
		name: f.name,
		mode: f.mode,
		time: f.time,
		repeat: f.mode === 'once' ? '' : f.repeat,
		days: f.mode === 'repeat' && f.repeat === 'custom' ? f.schedule_days : '',
		date: f.mode === 'once' ? f.date : '',
		start_date: f.mode === 'repeat' ? f.start_date : '',
		end_date: f.mode === 'repeat' ? f.end_date : '',
		skip_if_online: f.skip_if_online || '1',
		verify: f.verify || '1',
		retry: f.retry || '2',
		retry_interval: f.retry_interval || '60',
		verify_timeout: f.verify_timeout || '300',
		note: f.note || '',
		enabled: f.enabled || '1'
	};
	var err = scheduleValidate(payload);
	if (err) {
		ui.addNotification(null, E('p', err), 'danger');
		return;
	}
	return action(btn, s.id ? callUpdateSchedule(payload) : callAddSchedule(payload), root, s.id ? '任务已更新' : '任务已创建').then(function() {
		closeModal(root);
	});
}

function showScheduleModal(schedule, root) {
	var s = schedule || {};
	if (!state.devices.length) {
		ui.addNotification(null, E('p', '请先添加设备，再创建定时任务。'), 'warning');
		return;
	}
	var mode = s.mode || 'repeat';
	var repeat = s.repeat || 'daily';
	var selectedDevice = s.device || state.scheduleDevice || (state.devices[0] && state.devices[0].id);
	var dayChips = [ [ '1', '一' ], [ '2', '二' ], [ '3', '三' ], [ '4', '四' ], [ '5', '五' ], [ '6', '六' ], [ '7', '日' ] ].map(function(d) {
		var checked = selectedDayValue(s, repeat, d[0]);
		return E('label', { 'class': 'lw-day-chip' }, [
			checkboxInput('day_' + d[0], checked),
			E('span', {}, d[1])
		]);
	});

	var modeSelect = selectField('mode', '任务类型', mode, [ [ 'repeat', '按周期重复' ], [ 'once', '仅执行一次' ] ]);
	var repeatField = selectField('repeat', '重复规则', repeat, [
		[ 'daily', '每天' ], [ 'workday', '周一至周五' ], [ 'weekend', '周六、周日' ], [ 'custom', '自定义星期' ]
	]);
	var onceDate = field('date', '执行日期 *', s.date || ymdString(new Date()), 'date');
	var customDays = E('div', { 'class': 'lw-field lw-wide lw-custom-days' }, [ E('span', {}, '选择星期 *'), E('div', { 'class': 'lw-day-chips' }, dayChips) ]);
	var rangeStart = field('start_date', '生效开始日期', s.start_date || '', 'date');
	var rangeEnd = field('end_date', '生效结束日期', s.end_date || '', 'date');

	var timeField = field('time', '执行时间 *', s.time || '09:00', 'time');
	var ruleGrid = E('div', { 'class': 'lw-rule-grid' }, [ modeSelect, timeField, repeatField, onceDate, customDays, rangeStart, rangeEnd ]);
	var ruleBox = E('div', { 'class': 'lw-rule-box lw-wide' }, [
		E('div', { 'class': 'lw-form-section-title' }, [ '执行规则', E('span', { 'class': 'lw-form-section-hint' }, '按路由器本地时间调度') ]),
		ruleGrid
	]);


	var enabledToggle = E('label', { 'class': 'lw-enable-inline lw-sched-enabled lw-wide' }, [
		E('span', {}, '启用任务'),
		checkboxInput('enabled', s.enabled !== '0')
	]);

	var body = E('div', { 'class': 'lw-modal-form lw-sched-form' }, [
		E('div', { 'class': 'lw-form-section-title lw-wide' }, [ '任务信息' ]),
		enabledToggle,
		field('name', '任务名称 *', s.name, 'text', '例如：工作日唤醒 NAS'),
		selectField('device', '目标设备 *', selectedDevice, state.devices.map(function(d) {
			return [ d.id, (d.name || d.ip || d.mac) + (d.ip ? '（' + d.ip + '）' : '') ];
		})),
		ruleBox,
		E('div', { 'class': 'lw-form-section-title lw-wide' }, [ '执行选项' ]),
		E('div', { 'class': 'lw-option-box lw-wide' }, [
			E('div', { 'class': 'lw-option-grid' }, [
				E('label', { 'class': 'lw-option-check' }, [ checkboxInput('skip_if_online', s.skip_if_online !== '0'), E('span', {}, '设备已在线时跳过') ]),
				E('label', { 'class': 'lw-option-check' }, [ checkboxInput('verify', s.verify !== '0'), E('span', {}, '唤醒后自动检测结果') ]),
				selectField('retry', '失败重试次数', s.retry || '2', [ [ '0', '不重试' ], [ '1', '1 次' ], [ '2', '2 次' ], [ '3', '3 次' ] ]),
		field('retry_interval', '重试间隔（秒）', s.retry_interval || '60', 'number'),
		field('verify_timeout', '结果检测超时（秒）', s.verify_timeout || '300', 'number')
			])
		]),
		textareaField('note', '备注', s.note, '可选，例如：会议开始前自动开机')
	]);

	var modeEl = body.querySelector('[name="mode"]');
	var repeatEl = body.querySelector('[name="repeat"]');
	function sync() {
		var once = modeEl && modeEl.value === 'once';
		var custom = repeatEl && repeatEl.value === 'custom';
		var rep = body.querySelector('[name="repeat"]');
		var repField = rep ? rep.closest('.lw-field') : null;
		var onceField = body.querySelector('[name="date"]') ? body.querySelector('[name="date"]').closest('.lw-field') : null;
		var customField = body.querySelector('.lw-custom-days');
		var startField = body.querySelector('[name="start_date"]') ? body.querySelector('[name="start_date"]').closest('.lw-field') : null;
		var endField = body.querySelector('[name="end_date"]') ? body.querySelector('[name="end_date"]').closest('.lw-field') : null;
		if (repField) repField.classList.toggle('hidden', once);
		if (onceField) onceField.classList.toggle('hidden', !once);
		if (customField) customField.classList.toggle('hidden', once || !custom);
		if (startField) startField.classList.toggle('hidden', once);
		if (endField) endField.classList.toggle('hidden', once);
	}
	if (modeEl) modeEl.addEventListener('change', sync);
	if (repeatEl) repeatEl.addEventListener('change', sync);
	sync();

	showBlurModal(root, s.id ? '编辑定时任务' : '新建定时任务', [
		body,
		E('div', { 'class': 'right lw-modal-actions' }, [
			E('button', { 'class': 'btn', click: function() { closeModal(root); } }, '取消'),
			E('button', { 'class': 'btn cbi-button-positive', click: function(ev) {
				submitScheduleForm(body, s, root, ev.currentTarget);
			}}, s.id ? '保存修改' : '创建任务')
		])
	], 'lw-modal lw-sched-modal');
}

function selectedDayValue(s, repeat, day) {
	if (repeat === 'daily')
		return true;
	if (repeat === 'workday')
		return day <= '5';
	if (repeat === 'weekend')
		return day >= '6';
	var days = scheduleDays(s).map(String);
	if (!days.length)
		return true;
	return days.indexOf(day) >= 0;
}

function showLogsModal(schedule, root) {
	var title = schedule ? '执行记录 · ' + (schedule.name || '') : '执行记录';
	var list = E('div', { 'class': 'lw-log-list' }, E('div', { 'class': 'lw-log-empty' }, '正在读取...'));
	var body = E('div', { 'class': 'lw-log-body' }, [ list ]);
	showBlurModal(root, title, [
		body,
		E('div', { 'class': 'right lw-modal-actions' }, [
			E('button', { 'class': 'btn', click: function() { closeModal(root); } }, '关闭')
		])
	], 'lw-modal lw-log-modal');
	callScheduleLogs({ limit: 1000 }).then(function(res) {
		apiError(res, '读取执行记录失败');
		var items = (res.data && res.data.items) || [];
		var lines = items.map(function(it) { return it.line || ''; }).filter(function(line) {
			if (!schedule)
				return true;
			var parts = line.split('\t');
			return parts.length >= 3 && parts[2] === schedule.id;
		});
		list.innerHTML = '';
		if (!lines.length) {
			list.appendChild(E('div', { 'class': 'lw-log-empty' }, '暂无执行记录。任务触发后会在这里显示结果。'));
			return;
		}
		lines.reverse().forEach(function(line) {
			var parts = line.split('\t');
			var level = (parts[1] || 'info').toLowerCase();
			list.appendChild(E('div', { 'class': 'lw-log-line lw-log-' + level }, [
				E('span', { 'class': 'lw-log-time' }, parts[0] || ''),
				E('span', { 'class': 'lw-log-level' }, level),
				E('span', { 'class': 'lw-log-msg' }, parts.slice(3).join(' ') || parts.join(' '))
			]));
		});
	}).catch(function(err) {
		list.innerHTML = '';
		list.appendChild(E('div', { 'class': 'lw-log-empty' }, err.message || '读取失败'));
	});
}

function renderBody(root) {
	var content = E('div', { 'class': 'lan-wake' }, [
		E('style', {}, css()),
		headerTabs(root),
		dependencyBanner(),
		state.tab === 'schedules' ? scheduleSection(root) : (state.tab === 'logs' ? logSection(root) : deviceSection(root)),
		aboutSection(state.tab === 'schedules')
	]);
	root.innerHTML = '';
	root.appendChild(content);
	syncRuntimeTheme(content);
}
function css() {
	return '.lan-wake{--lw-blue:#155eef;--lw-green:#16a34a;--lw-red:#ef4444;--lw-orange:#f59e0b;--lw-gray:#667085;color:#111827;max-width:1280px;margin:0 auto}' +
	'.lw-head{display:block;margin-bottom:14px}.lw-head h2{box-sizing:border-box;width:100%;font-size:26px;margin:0;font-weight:700;background:#fff;border-radius:6px;padding:16px 22px;color:#1f1b4d;box-shadow:0 8px 18px rgba(15,23,42,.08)}.lw-head p{margin:0;color:#667085}.lw-actions{display:flex;gap:8px;flex-wrap:wrap}.btn{border:1px solid #d7deea;background:#fff;border-radius:8px;padding:8px 12px;color:#1f2a44;cursor:pointer;text-decoration:none;line-height:1.2}.btn:hover{border-color:#98a2b3}.btn[disabled],a[disabled]{opacity:.45;pointer-events:none}.cbi-button-positive{background:var(--lw-blue)!important;color:#fff!important;border-color:var(--lw-blue)!important}.lw-danger{color:#ef4444!important;border-color:#fecaca!important;background:#fff7f7!important}.is-loading{opacity:.8}.lw-alert{border:1px solid #fed7aa;background:#fff7ed;color:#9a3412;border-radius:8px;padding:12px 14px;margin-bottom:16px}.lw-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}.lw-stat{border:1px solid #d9e0ea;border-radius:6px;background:#fff;padding:16px;display:flex;gap:16px;align-items:center;min-height:60px;box-shadow:0 1px 3px rgba(15,23,42,.04)}.lw-stat-icon{width:42px;height:42px;border-radius:10px;background:#4f46e5;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 10px 18px rgba(79,70,229,.16)}.lw-stat-symbol{font-size:22px;font-weight:700;line-height:1}.lw-network-icon{width:24px;height:24px;display:block;background:currentColor;-webkit-mask:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjYiIGhlaWdodD0iNiIgcng9IjEiLz48cmVjdCB4PSIyIiB5PSIxNiIgd2lkdGg9IjYiIGhlaWdodD0iNiIgcng9IjEiLz48cmVjdCB4PSI5IiB5PSIyIiB3aWR0aD0iNiIgaGVpZ2h0PSI2IiByeD0iMSIvPjxwYXRoIGQ9Ik01IDE2di0zYTEgMSAwIDAgMSAxLTFoMTJhMSAxIDAgMCAxIDEgMXYzIi8+PHBhdGggZD0iTTEyIDEyVjgiLz48L3N2Zz4=\") center/24px 24px no-repeat;mask:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjYiIGhlaWdodD0iNiIgcng9IjEiLz48cmVjdCB4PSIyIiB5PSIxNiIgd2lkdGg9IjYiIGhlaWdodD0iNiIgcng9IjEiLz48cmVjdCB4PSI5IiB5PSIyIiB3aWR0aD0iNiIgaGVpZ2h0PSI2IiByeD0iMSIvPjxwYXRoIGQ9Ik01IDE2di0zYTEgMSAwIDAgMSAxLTFoMTJhMSAxIDAgMCAxIDEgMXYzIi8+PHBhdGggZD0iTTEyIDEyVjgiLz48L3N2Zz4=\") center/24px 24px no-repeat}.lw-stat.green .lw-stat-icon{background:#059669}.lw-stat.red .lw-stat-icon{background:#ef4444}.lw-stat.gray .lw-stat-icon{background:#98a2b3}.lw-stat.orange .lw-stat-icon{background:#f59e0b}.lw-stat-label{color:#344054;margin-bottom:5px;font-size:13px;font-weight:500}.lw-stat-value{font-size:24px;font-weight:700;line-height:1;color:#1f1b4d}.lw-stat.green .lw-stat-value{color:#00805f}.lw-stat.red .lw-stat-value{color:#344054}.lw-stat.gray .lw-stat-value{color:#1f1b4d}.lw-stat-value small{font-size:14px;margin-left:6px;font-weight:600}.lw-filters{display:grid;grid-template-columns:44px 44px 180px 180px minmax(260px,520px) minmax(280px,1fr);gap:12px;align-items:center;margin-bottom:18px}.lw-toolbar-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.lw-filters input,.lw-filters select,.lw-field input,.lw-field select,.lw-field textarea{width:100%;box-sizing:border-box;border:1px solid #d7deea;border-radius:8px;background:#fff;color:#111827;padding:10px 12px;min-height:40px}.lw-filters button.active{background:#155eef;color:#fff;border-color:#155eef}.lw-view-btn{min-height:40px;padding:0!important;font-size:20px;font-weight:800;display:flex;align-items:center;justify-content:center}.lw-grid-icon{width:17px;height:17px;display:grid;grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(2,1fr);gap:3px}.lw-grid-icon:before{content:\"\";display:block;background:currentColor;border-radius:2px;box-shadow:10px 0 0 currentColor,0 10px 0 currentColor,10px 10px 0 currentColor}.lw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}.lw-card{position:relative;border:1px solid #e5eaf3;border-radius:10px;padding:16px;background:#fff;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;overflow:hidden}.lw-card:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(15,23,42,.08)}.lw-card.st-online{background:linear-gradient(145deg,#fff,#f0fdf4)}.lw-card.st-offline{background:linear-gradient(145deg,#fff,#fff1f2)}.lw-card.st-waking{background:linear-gradient(145deg,#fff,#fffbeb)}.lw-card.st-shutting{background:linear-gradient(145deg,#fff,#fff7ed)}.lw-card.st-unknown,.lw-card.st-unchecked{background:linear-gradient(145deg,#fff,#f8fafc)}.lw-card.is-disabled{opacity:.65}.lw-card-head{display:flex;align-items:center;gap:8px}.lw-status-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#98a2b3}.lw-status-dot.online{background:#16a34a}.lw-status-dot.offline{background:#ef4444}.lw-status-dot.waking{background:#f59e0b;animation:lwPulse 1.2s infinite}.lw-status-dot.shutting{background:#f97316;animation:lwPulse 1.2s infinite}.lw-status-text{font-weight:700;font-size:13px;color:#344054}.lw-device-icon{margin-left:auto;width:42px;height:42px;border-radius:50%;background:rgba(102,112,133,.10);display:flex;align-items:center;justify-content:center;color:#667085;font-size:22px}.lw-name{font-size:20px;font-weight:800;margin:12px 0 8px;letter-spacing:0}.lw-tagline{display:flex;gap:8px;margin-bottom:12px}.lw-tagline span{background:#eef4ff;color:#155eef;border-radius:6px;padding:3px 8px;font-size:12px;font-weight:700}.lw-addr{line-height:1.8;color:#344054}.lw-meta{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:12px 0;color:#667085}.lw-meta b{color:#344054;font-weight:600}.lw-progress{font-weight:800;color:#b45309;margin-bottom:10px}.lw-table{border:1px solid #e5eaf3;border-radius:10px;overflow:auto;background:#fff}.lw-row{display:grid;grid-template-columns:110px 1.4fr 1fr 1.2fr 1fr 1fr 2fr;gap:12px;align-items:center;padding:12px 14px;border-top:1px solid #eef2f7;min-width:900px}.lw-row-head{border-top:0;background:#f8fafc;color:#667085;font-weight:700}.lw-empty{text-align:center;border:1px dashed #cbd5e1;border-radius:12px;padding:48px 16px;background:#f8fafc}.lw-about{border:1px solid #d9e0ea;border-radius:6px;background:#fff;margin-top:28px;padding:14px 18px;box-shadow:0 1px 3px rgba(15,23,42,.04)}.lw-about-title{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700;margin-bottom:12px;color:#344054}.lw-info-icon{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border:1.5px solid #667085;border-radius:50%;font-size:10px;font-weight:700;color:#667085;line-height:1}.lw-about-body{display:flex;justify-content:space-between;gap:24px;align-items:flex-end}.lw-about-left{line-height:1.7;color:#344054}.lw-about-label{color:#344054}.lw-about a,.lw-about-linklike{color:#5b42f3;text-decoration:none}.lw-about-right{color:#344054;text-align:right;white-space:nowrap}.lw-copy-mark{display:inline-block;font-size:145%;line-height:0;position:relative;top:-.28em}.lw-modal-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;min-width:min(900px,80vw)}.lw-tabs-bar{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid #e5eaf3;margin-bottom:8px}.lw-tabs{display:flex;align-items:center;gap:18px}.lw-tabs button{border:0;background:transparent;padding:12px;color:#344054;font-weight:700;cursor:pointer}.lw-tabs button.active{color:#155eef;border-bottom:2px solid #155eef}.lw-enable-inline{display:flex;align-items:center;gap:8px;margin:0 0 0 auto;font-weight:700;color:#344054;white-space:nowrap;line-height:1}.lw-enable-inline span{display:inline-flex;align-items:center;height:18px}.lw-enable-inline input{margin:-7px 0 0 0}.lw-tab-panel{display:none;grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.lw-tab-panel.active{display:grid}.lw-field span,.lw-toggle span{display:block;font-weight:700;margin-bottom:6px;color:#344054}.lw-wide{grid-column:1/-1}.lw-field textarea{min-height:86px}.lw-toggle{display:flex;align-items:center;justify-content:space-between;border:1px solid #e5eaf3;border-radius:8px;padding:10px 12px}.lw-toggle span{margin:0}.lw-icon-preview{height:40px;min-height:40px;border:1px solid #d7deea;border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:flex-start;color:#155eef;padding:0 12px}.lw-icon-preview-symbol{width:34px;height:34px;border-radius:50%;background:rgba(21,94,239,.08);display:inline-flex;align-items:center;justify-content:center;text-align:center;font-size:22px;line-height:34px}.right{text-align:right;margin-top:14px}.right .btn{margin-left:8px}@keyframes lwPulse{0%{box-shadow:0 0 0 0 rgba(245,158,11,.45)}70%{box-shadow:0 0 0 8px rgba(245,158,11,0)}100%{box-shadow:0 0 0 0 rgba(245,158,11,0)}}' +
	'.lan-wake{max-width:1280px}.lw-stats{grid-template-columns:repeat(5,minmax(0,1fr))}.lw-stat.blue .lw-stat-icon{background:#155eef;box-shadow:0 10px 18px rgba(21,94,239,.16)}.lw-filters{grid-template-columns:44px 44px 180px minmax(260px,520px) minmax(280px,1fr)}.lw-row{grid-template-columns:110px 1.4fr 1fr 1.2fr 1fr 2fr;min-width:780px}.lw-filters select,.lw-filters input,.lw-filters>button,.lw-toolbar-actions .btn{height:44px;min-height:44px;box-sizing:border-box}.lw-toolbar-actions .btn{display:inline-flex;align-items:center;justify-content:center;padding:0 14px}.lw-empty,.lw-empty h3,.lw-empty p{background:transparent!important}.modal.lw-modal,.cbi-modal.lw-modal{width:min(1040px,calc(100vw - 64px))!important;max-width:min(1040px,calc(100vw - 64px))!important;overflow-x:hidden!important;position:relative!important}.lw-modal,.lw-modal *{box-sizing:border-box!important}.lw-modal .modal-body,.lw-modal .cbi-section,.lw-modal>div{overflow-x:hidden!important}.lw-modal h4,.lw-modal .modal-title{font-size:16px!important;font-weight:700!important;border-radius:6px!important}.lw-modal-form{min-width:0!important;width:calc(100% - 24px)!important;max-width:calc(100% - 24px)!important;max-height:calc(100vh - 230px);box-sizing:border-box;overflow-y:auto;overflow-x:hidden!important;padding:2px 6px;margin:0 auto}.lw-tab-panel,.lw-field,.lw-toggle{min-width:0;max-width:100%}.lw-tab-panel.active{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}.lw-field input,.lw-field select,.lw-field textarea{width:100%!important;max-width:100%!important}.lw-toggle{min-height:48px}.lw-modal-actions{display:flex!important;justify-content:center!important;align-items:center!important;gap:10px;width:calc(100% - 24px)!important;max-width:calc(100% - 24px)!important;box-sizing:border-box;position:sticky;bottom:0;background:#fff;padding:12px 6px 0;margin:12px auto 0;z-index:2;overflow:visible!important;text-align:center!important}.lw-modal-actions .btn{display:inline-flex!important;align-items:center;justify-content:center;float:none!important;position:static!important;margin:0!important;min-width:76px;white-space:nowrap}.lw-modal-actions .cbi-button-positive{background:#155eef!important;border-color:#155eef!important;color:#fff!important}.lw-info-icon{position:relative;top:-1px}.lw-about a,.lw-about-linklike{color:#6F67E0}.lw-copy-mark{top:calc(-.08em + 7px)}' +
	'.lw-enable-inline input{position:relative!important;top:-1px!important;margin:0!important}.lw-field input,.lw-field select{height:40px!important;min-height:40px!important}.lw-modal-form>.lw-toggle{height:40px!important;min-height:40px!important;padding:0 12px!important;align-self:end!important}.lw-wake-stat-icon{width:23px;height:23px;display:block;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%272.3%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M21%2012a9%209%200%200%201-15%206.7L3%2016%27/%3E%3Cpath%20d%3D%27M3%2021v-5h5%27/%3E%3Cpath%20d%3D%27M3%2012a9%209%200%200%201%2015-6.7L21%208%27/%3E%3Cpath%20d%3D%27M21%203v5h-5%27/%3E%3C/svg%3E") center/23px 23px no-repeat;mask:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%272.3%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M21%2012a9%209%200%200%201-15%206.7L3%2016%27/%3E%3Cpath%20d%3D%27M3%2021v-5h5%27/%3E%3Cpath%20d%3D%27M3%2012a9%209%200%200%201%2015-6.7L21%208%27/%3E%3Cpath%20d%3D%27M21%203v5h-5%27/%3E%3C/svg%3E") center/23px 23px no-repeat}.lw-svg-icon{display:block;width:24px;height:24px;background:currentColor;-webkit-mask:var(--lw-icon-url) center/contain no-repeat;mask:var(--lw-icon-url) center/contain no-repeat}.lw-icon-preview{height:40px!important;min-height:40px!important;box-sizing:border-box!important;margin:0!important;padding:0 12px!important;align-items:center!important;justify-content:flex-start!important}.lw-icon-preview-field .lw-icon-preview{position:relative!important;top:10px!important;margin-top:0!important}.lw-icon-preview-symbol{display:inline-flex!important;align-items:center!important;justify-content:center!important;line-height:1!important}.lw-settings-auto-check{position:absolute;top:33px;right:32px;z-index:3;display:flex;align-items:center;gap:6px;font-weight:700;color:#344054;white-space:nowrap}.lw-settings-auto-check span{margin:0}.lw-settings-auto-check input{position:relative!important;top:-1px!important;margin:0!important}.lw-filters{grid-template-columns:44px 44px 131px 245px minmax(260px,1fr)!important}.lw-grid{grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:14px!important}.lw-card{padding:14px!important}.lw-actions{gap:6px!important}.lw-actions .btn{padding:7px 9px!important}' +
	'.lw-icon-preview-field .lw-icon-preview{border-color:transparent!important;background:transparent!important;padding:0!important}.lw-icon-preview-field .lw-icon-preview-symbol{background:transparent!important;width:44px!important;height:40px!important;font-size:32px!important}.lw-icon-preview-field .lw-svg-icon{width:32px!important;height:32px!important}.lw-backend-wait{border:1px dashed #cbd5e1;border-radius:12px;background:#f8fafc;padding:36px 18px;text-align:center}.lw-backend-wait h3{margin:0 0 10px;font-size:18px;color:#1f1b4d}.lw-backend-wait p{margin:6px 0;color:#475467}.lw-backend-detail{font-size:12px;color:#98a2b3!important;word-break:break-all}' +
	'.lw-device-toggles{display:flex;align-items:center;justify-content:flex-end;gap:16px;flex-wrap:wrap;margin-left:auto}.lw-device-toggles .lw-enable-inline{margin:0}.lw-device-toggles .lw-enable-inline input{top:-1px!important}.lw-status-dot.online{background:#00966B!important}.lw-device-icon.online{background:rgba(0,150,107,.10)!important;color:#00966B!important}.lw-device-icon.offline{background:rgba(239,68,68,.10)!important;color:#ef4444!important}.lw-device-icon.waking{background:rgba(241,164,41,.13)!important;color:#F1A429!important}.lw-device-icon.unknown,.lw-device-icon.unchecked{background:rgba(102,112,133,.10)!important;color:#98a2b3!important}.lw-card[draggable=true]{cursor:grab}.lw-card.is-dragging{opacity:.45}.lw-card.is-drop-target{outline:2px dashed #155eef;outline-offset:4px;box-shadow:0 0 0 4px rgba(21,94,239,.08)!important}' +
	'.lw-scan-panel{border:1px solid #e5eaf3;border-radius:8px;background:#f8fafc;padding:12px;margin-bottom:4px}.lw-scan-title{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#344054;font-weight:800}.lw-scan-title .cbi-button-positive{background:#155eef!important;border-color:#155eef!important;color:#fff!important}.lw-scan-title .cbi-button-positive[disabled]{opacity:.65}.lw-scan-results{margin-top:10px}.lw-scan-empty{border:1px dashed #cbd5e1;border-radius:8px;padding:14px;text-align:center;color:#667085;background:#fff}.lw-scan-error{color:#b42318;border-color:#fecaca;background:#fff7f7}.lw-scan-table{border:1px solid #e5eaf3;border-radius:8px;overflow:auto;background:#fff}.lw-scan-row{display:grid;grid-template-columns:1fr 1.25fr 1.2fr 1.2fr 78px;gap:10px;align-items:center;padding:9px 12px;border-top:1px solid #eef2f7;min-width:760px;color:#344054}.lw-scan-row:first-child{border-top:0}.lw-scan-head{background:#f8fafc;color:#344054;font-weight:800}.lw-scan-row .btn{padding:6px 10px!important}' +
	'.lan-wake.is-modal-blurred{filter:blur(8px);opacity:.62;pointer-events:none;user-select:none;transition:filter .18s ease,opacity .18s ease}.lan-wake.lan-wake-dark.is-modal-blurred{opacity:.48}' +
	'.lw-inline-timer{margin-left:8px;color:#b45309;font-weight:800}' +
	'.lw-wake-btn{background:#fff!important;border-color:#00966B!important;color:#00966B!important}.lw-wake-btn-waking{background:#fff!important;border-color:#F1A429!important;color:#F1A429!important}' +
	'.lw-icon-schedule-row{display:grid;grid-template-columns:72px minmax(0,1fr);gap:12px;align-items:start;min-width:0}.lw-icon-schedule-row .lw-icon-preview-field{min-width:0}.lw-icon-schedule-row .lw-icon-preview-field>span{white-space:nowrap}.lw-schedule-box{min-width:0}.lw-schedule-box>span{display:block;width:256px;margin-left:auto}.lw-schedule-fields{display:grid;grid-template-columns:124px 124px;gap:8px;justify-content:end}.lw-schedule-fields select{grid-column:1}.lw-schedule-fields input{grid-column:2;grid-row:1}.lw-schedule-fields input,.lw-schedule-fields select{width:100%;min-width:0}.lw-schedule-days{display:flex;gap:5px;flex-wrap:nowrap;margin-top:8px;justify-content:flex-end;white-space:nowrap}.lw-schedule-days.hidden{display:none!important}.lw-schedule-days label{display:inline-flex;align-items:center;border:1px solid #d7deea;border-radius:7px;padding:2px 6px;background:#fff;color:#344054;font-weight:600;line-height:18px;white-space:nowrap;position:relative}.lw-schedule-days input[type="checkbox"]{appearance:none!important;-webkit-appearance:none!important;width:15px!important;height:15px!important;min-width:15px!important;min-height:15px!important;max-width:15px!important;max-height:15px!important;margin:0!important;position:absolute!important;left:6px!important;top:4px!important;opacity:0!important;transform:none!important}.lw-schedule-days span{display:inline-flex!important;align-items:center!important;gap:3px!important;margin:0!important;font-size:12px!important;line-height:18px!important;font-weight:600!important;position:relative!important}.lw-schedule-days span:before{content:"";display:inline-block;width:15px;height:15px;min-width:15px;border:1px solid #bfc8d8;border-radius:4px;background:#fff;box-sizing:border-box;position:relative;top:-1px}.lw-schedule-days input[type="checkbox"]:checked+span:before{background:#6f67e0;border-color:#6f67e0}.lw-schedule-days input[type="checkbox"]:checked+span:after{content:"";position:absolute;left:2px;top:2px;width:11px;height:11px;background:#fff;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cpath fill=%27black%27 d=%27M6.2 11.2 2.7 7.8 1.3 9.2l4.9 4.9 8.5-8.5-1.4-1.4z%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cpath fill=%27black%27 d=%27M6.2 11.2 2.7 7.8 1.3 9.2l4.9 4.9 8.5-8.5-1.4-1.4z%27/%3E%3C/svg%3E") center/contain no-repeat}.lw-schedule-alarm{margin-left:auto;width:24px;height:24px;border-radius:50%;background:rgba(241,164,41,.13);display:inline-flex;align-items:center;justify-content:center;color:#F1A429}.lw-schedule-alarm:before{content:"";display:block;width:16px;height:16px;background:currentColor;-webkit-mask:var(--lw-schedule-icon) center/contain no-repeat;mask:var(--lw-schedule-icon) center/contain no-repeat}.lw-schedule-alarm+.lw-device-icon{margin-left:6px}' +
	'.lw-row-head{color:#344054!important;font-weight:800}.lw-list-head{color:#344054;font-weight:800}.lw-row:not(.lw-row-head){color:#344054}.lw-list-status{display:flex;align-items:center;gap:8px;font-weight:700;color:#344054}.lw-list-device{font-weight:800;color:#101828}.lw-list-ip,.lw-list-mac{color:#1f2a44;font-weight:500}.lw-list-seen{color:#344054;font-weight:700}.lw-list-actions{color:#344054}' +
	'.lan-wake.lan-wake-dark .lw-row-head,.lan-wake.lan-wake-dark .lw-list-head{color:#CCCCCC!important}.lan-wake.lan-wake-dark .lw-row:not(.lw-row-head){color:#e5e7eb!important}.lan-wake.lan-wake-dark .lw-list-status,.lan-wake.lan-wake-dark .lw-list-seen,.lan-wake.lan-wake-dark .lw-list-actions{color:#CCCCCC!important}.lan-wake.lan-wake-dark .lw-list-device{color:#f2f4f7!important}.lan-wake.lan-wake-dark .lw-list-ip,.lan-wake.lan-wake-dark .lw-list-mac{color:#d0d5dd!important}' +
	'@media (max-width:1250px){.lw-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}}@media (max-width:1000px){.lw-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media (max-width:760px){.lw-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}' +
	'.lan-wake.lan-wake-dark{--ls-panel:rgba(255,255,255,.18);--ls-panel-soft:rgba(255,255,255,.24);--ls-border:rgba(255,255,255,.16);color:#e5e7eb}.lan-wake.lan-wake-dark .lw-head h2{background:var(--ls-panel);border:1px solid var(--ls-border);color:#CCCCCC;box-shadow:0 8px 18px rgba(0,0,0,.18)}.lan-wake.lan-wake-dark .lw-card,.lan-wake.lan-wake-dark .lw-stat,.lan-wake.lan-wake-dark .lw-table,.lan-wake.lan-wake-dark .lw-about,.lan-wake.lan-wake-dark .lw-backend-wait{background:var(--ls-panel)!important;border-color:var(--ls-border)!important;color:#e5e7eb;box-shadow:0 1px 3px rgba(0,0,0,.16)}.lan-wake.lan-wake-dark .lw-card.st-online,.lan-wake.lan-wake-dark .lw-card.st-offline,.lan-wake.lan-wake-dark .lw-card.st-waking,.lan-wake.lan-wake-dark .lw-card.st-shutting,.lan-wake.lan-wake-dark .lw-card.st-unknown,.lan-wake.lan-wake-dark .lw-card.st-unchecked{background:var(--ls-panel)!important}.lan-wake.lan-wake-dark .btn,.lan-wake.lan-wake-dark .lw-filters input,.lan-wake.lan-wake-dark .lw-filters select,.lan-wake.lan-wake-dark .lw-field input,.lan-wake.lan-wake-dark .lw-field select,.lan-wake.lan-wake-dark .lw-field textarea{background:var(--ls-panel-soft)!important;color:#e5e7eb!important;border-color:var(--ls-border)!important}.lan-wake.lan-wake-dark .cbi-button-positive{background:var(--lw-blue)!important;color:#fff!important;border-color:var(--lw-blue)!important}.lan-wake.lan-wake-dark .lw-head p,.lan-wake.lan-wake-dark .lw-stat-label,.lan-wake.lan-wake-dark .lw-meta,.lan-wake.lan-wake-dark .lw-about-left,.lan-wake.lan-wake-dark .lw-about-right,.lan-wake.lan-wake-dark .lw-about-label,.lan-wake.lan-wake-dark .lw-addr,.lan-wake.lan-wake-dark .lw-backend-wait p{color:#d0d5dd!important}.lan-wake.lan-wake-dark .lw-name,.lan-wake.lan-wake-dark .lw-meta b,.lan-wake.lan-wake-dark .lw-field span,.lan-wake.lan-wake-dark .lw-toggle span,.lan-wake.lan-wake-dark .lw-about-title,.lan-wake.lan-wake-dark .lw-status-text,.lan-wake.lan-wake-dark .lw-stat-value,.lan-wake.lan-wake-dark .lw-empty h3,.lan-wake.lan-wake-dark .lw-backend-wait h3{color:#CCCCCC!important}.lan-wake.lan-wake-dark .lw-row-head,.lan-wake.lan-wake-dark .lw-empty{background:var(--ls-panel)!important;border-color:var(--ls-border)!important}.lan-wake.lan-wake-dark .lw-row{border-color:var(--ls-border)!important}.lan-wake.lan-wake-dark .lw-device-icon{background:rgba(255,255,255,.14)!important}.lan-wake.lan-wake-dark .lw-modal-actions{background:transparent}.lan-wake.lan-wake-dark .lw-wake-btn,.lan-wake.lan-wake-dark .lw-wake-btn-waking{background:transparent!important}.lan-wake.lan-wake-dark .lw-about a,.lan-wake.lan-wake-dark .lw-about-linklike{color:#9b94ff!important}' +
	'.lan-wake-dark-page .lw-scan-panel,.lan-wake-dark-page .lw-scan-table,.lan-wake-dark-page .lw-scan-empty{background:var(--ls-panel)!important;border-color:var(--ls-border)!important;color:#d0d5dd!important}.lan-wake-dark-page .lw-scan-title,.lan-wake-dark-page .lw-scan-head{color:#CCCCCC!important}.lan-wake-dark-page .lw-scan-head{background:var(--ls-panel-soft)!important}.lan-wake-dark-page .lw-scan-row{border-color:var(--ls-border)!important;color:#e5e7eb!important}' +
	'.lan-wake-dark-page .lw-schedule-days label{background:var(--ls-panel-soft)!important;border-color:var(--ls-border)!important;color:#e5e7eb!important}.lan-wake-dark-page .lw-schedule-alarm{background:rgba(241,164,41,.18)!important;color:#F1A429!important}' +
	'.lan-wake-dark-page{--ls-panel:rgba(255,255,255,.18);--ls-panel-soft:rgba(255,255,255,.24);--ls-border:rgba(255,255,255,.16)}.lan-wake-dark-page .modal.lw-modal,.lan-wake-dark-page .cbi-modal.lw-modal{background:var(--ls-panel)!important;border:1px solid var(--ls-border)!important;color:#e5e7eb!important;box-shadow:0 18px 48px rgba(0,0,0,.45)!important}.lan-wake-dark-page .lw-modal h4,.lan-wake-dark-page .lw-modal .modal-title{background:var(--ls-panel-soft)!important;color:#CCCCCC!important;border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-modal .modal-body,.lan-wake-dark-page .lw-modal .cbi-section,.lan-wake-dark-page .lw-modal>div{background:transparent!important;color:#e5e7eb!important}.lan-wake-dark-page .lw-modal-form,.lan-wake-dark-page .lw-tab-panel,.lan-wake-dark-page .lw-tabs-bar{background:transparent!important;border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-modal .lw-field input,.lan-wake-dark-page .lw-modal .lw-field select,.lan-wake-dark-page .lw-modal .lw-field textarea{background:var(--ls-panel-soft)!important;color:#e5e7eb!important;border-color:var(--ls-border)!important;box-shadow:none!important}.lan-wake-dark-page .lw-modal .lw-field select,.lan-wake.lan-wake-dark .lw-filters select,.lan-wake.lan-wake-dark .lw-field select{color-scheme:dark;background-color:rgba(255,255,255,.24)!important;color:#e5e7eb!important}.lan-wake-dark-page .lw-modal .lw-field select option,.lan-wake.lan-wake-dark select option{background:#2b2d31!important;color:#e5e7eb!important}.lan-wake-dark-page .lw-modal .lw-field select option:checked,.lan-wake.lan-wake-dark select option:checked{background:#4f46e5!important;color:#fff!important}.lan-wake-dark-page .lw-modal .lw-field select option:hover,.lan-wake.lan-wake-dark select option:hover{background:#3b3d44!important;color:#fff!important}.lan-wake-dark-page .lw-modal .lw-field input:focus,.lan-wake-dark-page .lw-modal .lw-field select:focus,.lan-wake-dark-page .lw-modal .lw-field textarea:focus{border-color:#8b84ff!important;box-shadow:0 0 0 2px rgba(139,132,255,.22)!important}.lan-wake-dark-page .lw-modal .lw-field input::placeholder,.lan-wake-dark-page .lw-modal .lw-field textarea::placeholder{color:#b8c0cc!important}.lan-wake-dark-page .lw-modal .lw-field span,.lan-wake-dark-page .lw-modal .lw-toggle span,.lan-wake-dark-page .lw-modal .lw-enable-inline,.lan-wake-dark-page .lw-modal .lw-settings-auto-check{color:#CCCCCC!important}.lan-wake-dark-page .lw-modal .lw-tabs button{color:#b8c0cc!important}.lan-wake-dark-page .lw-modal .lw-tabs button.active{color:#8b84ff!important;border-bottom-color:#8b84ff!important}.lan-wake-dark-page .lw-modal .lw-icon-preview{background:transparent!important;border-color:transparent!important;color:#cdd3df!important}.lan-wake-dark-page .lw-modal .lw-modal-actions{background:transparent!important;border-color:transparent!important}.lan-wake-dark-page .lw-modal .btn{background:var(--ls-panel-soft)!important;color:#e5e7eb!important;border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-modal .cbi-button-positive{background:#4f46e5!important;color:#fff!important;border-color:#4f46e5!important}' +
	'@media (max-width:1100px){.lw-filters{grid-template-columns:44px 44px 1fr 1fr}.lw-filters input{grid-column:1/-1}.lw-toolbar-actions{grid-column:1/-1;justify-content:flex-end}}@media (max-width:900px){.lw-head{display:block}.lw-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.lw-about-body{display:block}.lw-about-right{text-align:left;margin-top:12px;white-space:normal}.lw-modal-form,.lw-tab-panel.active{grid-template-columns:1fr;min-width:0}.lw-wide{grid-column:auto}.lw-icon-schedule-row{grid-template-columns:1fr}}@media (max-width:560px){.lw-stats,.lw-filters,.lw-grid{grid-template-columns:1fr}.lw-toolbar-actions{justify-content:stretch}.lw-toolbar-actions .btn{flex:1}.lw-card{border-radius:8px}.lw-actions .btn{flex:1;text-align:center}.lw-head h2{font-size:22px}.lw-schedule-fields{grid-template-columns:1fr}}' +
	'.lw-page-tabs{display:inline-flex;gap:4px;margin-top:10px;background:#fff;border:1px solid #e5eaf3;border-radius:9px;padding:4px;box-shadow:0 1px 3px rgba(15,23,42,.04)}.lw-page-tab{border:0;background:transparent;border-radius:7px;padding:9px 15px;display:inline-flex;align-items:center;gap:8px;color:#475467;font-weight:700;font-size:14px;cursor:pointer}.lw-page-tab:hover{background:#f4f7fb}.lw-page-tab.active{background:#155eef;color:#fff}.lw-page-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 6px;border-radius:10px;background:#eef4ff;color:#155eef;font-size:12px;font-weight:800}.lw-page-tab.active .lw-page-tab-count{background:rgba(255,255,255,.22);color:#fff}.lw-sched-page .lw-stats{margin-bottom:16px}.lw-sched-toolbar{display:grid;grid-template-columns:minmax(220px,1.6fr) 160px 200px auto;gap:10px;align-items:center;margin-bottom:18px}.lw-sched-toolbar input,.lw-sched-toolbar select{width:100%;height:42px;min-height:42px;box-sizing:border-box;border:1px solid #d7deea;border-radius:8px;background:#fff;color:#111827;padding:0 12px}.lw-sched-search{position:relative}.lw-sched-search input{padding-left:34px}.lw-sched-search-icon{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:#98a2b3;font-size:18px;pointer-events:none}.lw-sched-toolbar-actions{display:flex;gap:8px;justify-content:flex-end;white-space:nowrap}.lw-sched-toolbar-actions .btn{height:42px;display:inline-flex;align-items:center;justify-content:center}.lw-sched-group{margin-bottom:20px}.lw-sched-group-head{display:flex;align-items:center;justify-content:space-between;padding:0 4px 9px}.lw-sched-group-title{font-size:15px;font-weight:800;color:#1f1b4d}.lw-sched-group-sub{margin-left:8px;color:#98a2b3;font-size:12px}.lw-sched-group-count{color:#667085;font-size:12px;font-weight:700}.lw-sched-table{border:1px solid #e5eaf3;border-radius:10px;background:#fff;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.04)}.lw-sched-row{display:grid;grid-template-columns:minmax(220px,2.1fr) minmax(150px,1.35fr) minmax(150px,1.35fr) minmax(120px,1.1fr) 96px 230px;gap:10px;align-items:center;padding:12px 16px;border-top:1px solid #eef2f7}.lw-sched-row:first-child{border-top:0}.lw-sched-head{background:#f8fafc;color:#667085;font-weight:700;font-size:12px;letter-spacing:.02em}.lw-sched-row.is-paused{background:#fcfcfd}.lw-sched-name{display:flex;align-items:center;gap:10px;min-width:0}.lw-switch{position:relative;display:inline-flex;flex:0 0 auto;cursor:pointer}.lw-switch input{position:absolute;opacity:0;width:0;height:0}.lw-switch-ui{width:36px;height:20px;border-radius:10px;background:#d0d5dd;position:relative;transition:background .16s ease;display:inline-block}.lw-switch-ui:after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .16s ease;box-shadow:0 1px 2px rgba(0,0,0,.2)}.lw-switch input:checked+.lw-switch-ui{background:#155eef}.lw-switch input:checked+.lw-switch-ui:after{transform:translateX(16px)}.lw-sched-name-text{min-width:0}.lw-sched-title{font-weight:800;color:#101828;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lw-sched-sub{display:flex;gap:6px;align-items:center;margin-top:5px;min-width:0}.lw-sched-chip{border-radius:5px;padding:2px 7px;font-size:11px;font-weight:800;background:#eef4ff;color:#155eef;white-space:nowrap}.lw-sched-chip.once{background:#fef3c7;color:#b45309}.lw-sched-chip.workday{background:#ecfdf5;color:#047857}.lw-sched-chip.weekend{background:#fdf2f8;color:#be185d}.lw-sched-chip.custom{background:#f3e8ff;color:#7e22ce}.lw-sched-sub-text{color:#98a2b3;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lw-sched-device-name{font-weight:700;color:#344054;font-size:13px}.lw-sched-device-ip{margin-top:4px;color:#98a2b3;font-size:12px;word-break:break-all}.lw-sched-rule-main{color:#344054;font-weight:600;font-size:13px}.lw-sched-rule-sub{margin-top:4px;color:#98a2b3;font-size:12px}.lw-sched-next-main{color:#1f1b4d;font-weight:800;font-size:13px}.lw-sched-next-sub{margin-top:4px;color:#98a2b3;font-size:12px}.lw-sched-status{display:inline-flex;align-items:center;border-radius:12px;padding:3px 9px;font-size:12px;font-weight:800;background:#eff4ff;color:#155eef;white-space:nowrap}.lw-sched-status-paused{background:#f2f4f7;color:#667085}.lw-sched-status-pending{background:#fff7e6;color:#b45309}.lw-sched-status-failed{background:#fff1f2;color:#b42318}.lw-sched-status-skipped{background:#f0f9ff;color:#0369a1}.lw-sched-status-done{background:#f0fdf4;color:#047857}.lw-sched-status-success{background:#ecfdf5;color:#047857}.lw-sched-status-waiting{background:#eff4ff;color:#155eef}.lw-sched-status-sub{margin-top:4px;color:#98a2b3;font-size:11px}.lw-sched-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.lw-sched-actions .btn{padding:6px 9px!important;font-size:12px;border-radius:6px}.lw-sched-del{color:#b42318!important;border-color:#fecaca!important;background:#fff7f7!important}.lw-sched-empty{border:1px dashed #cbd5e1;border-radius:12px;background:#f8fafc;text-align:center;padding:46px 20px}.lw-sched-empty-icon{font-size:34px;line-height:1}.lw-sched-empty h3{margin:12px 0 6px;color:#1f1b4d}.lw-sched-empty p{margin:0 auto 16px;max-width:520px;color:#667085}.lw-sched-badge{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px;padding:7px 9px;border:1px solid #fde68a;border-radius:7px;background:#fffbeb;color:#92400e;font-size:12px;font-weight:700;cursor:pointer}.lw-sched-badge:hover{border-color:#f59e0b}.lw-sched-badge-icon{font-size:13px}.lw-sched-badge-next{margin-left:auto;color:#b45309;font-weight:800}.lw-sched-summary-field{align-self:end}.lw-sched-summary{display:flex;align-items:center;gap:10px;justify-content:space-between;min-height:40px;border:1px solid #e5eaf3;border-radius:8px;background:#f8fafc;padding:6px 8px 6px 12px}.lw-sched-summary-text{color:#475467;font-size:13px;font-weight:600}.lw-summary-btn{padding:6px 10px!important;white-space:nowrap}.lw-icon-schedule-row.lw-icon-only{grid-template-columns:72px minmax(0,1fr)}.lw-sched-modal .lw-modal-form{max-height:calc(100vh - 230px)}.lw-rule-box{grid-column:1/-1;border:1px solid #e5eaf3;border-radius:10px;background:#f8fafc;padding:14px}.lw-rule-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.lw-form-section-title{display:flex;align-items:center;gap:8px;margin:2px 0 0;color:#1f1b4d;font-weight:800;font-size:14px}.lw-form-section-title:not(:first-child){margin-top:8px}.lw-rule-box .lw-form-section-title{margin-bottom:10px}.lw-form-section-hint{color:#98a2b3;font-size:12px;font-weight:500}.lw-custom-days{grid-column:1/-1}.lw-day-chips{display:flex;gap:6px;flex-wrap:wrap}.lw-day-chip{position:relative;display:inline-flex}.lw-day-chip input{position:absolute;opacity:0;width:0;height:0}.lw-day-chip span{display:inline-flex;align-items:center;justify-content:center;width:38px;height:34px;border:1px solid #d7deea;border-radius:8px;background:#fff;color:#475467;font-weight:700;cursor:pointer}.lw-day-chip input:checked+span{background:#155eef;border-color:#155eef;color:#fff}.lw-option-box{grid-column:1/-1;border:1px solid #e5eaf3;border-radius:10px;padding:14px;background:#fff}.lw-option-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end}.lw-option-check{display:flex;align-items:center;gap:8px;min-height:40px;font-weight:700;color:#344054}.lw-option-check span{font-weight:700!important;margin:0!important}.lw-option-check input{position:relative;top:-1px;margin:0}.lw-sched-enabled{position:static!important;margin:0!important;justify-content:flex-start!important;gap:8px}.lw-sched-enabled span{margin:0!important}.lw-sched-enabled input{position:relative!important;top:-1px!important;margin:0!important}.lw-log-modal .lw-modal-form{min-width:min(820px,80vw)}.lw-log-body{grid-column:1/-1;min-height:240px;max-height:calc(100vh - 300px);overflow:auto;border:1px solid #e5eaf3;border-radius:8px;background:#fff}.lw-log-list{padding:6px 0}.lw-log-empty{padding:40px 16px;text-align:center;color:#667085}.lw-log-line{display:grid;grid-template-columns:150px 60px minmax(0,1fr);gap:10px;padding:8px 12px;border-top:1px solid #f1f5f9;font-size:12px;align-items:center}.lw-log-line:first-child{border-top:0}.lw-log-time{color:#98a2b3}.lw-log-level{text-transform:uppercase;font-weight:800;font-size:11px;color:#155eef}.lw-log-error .lw-log-level,.lw-log-failed .lw-log-level{color:#b42318}.lw-log-warn .lw-log-level{color:#b45309}.lw-log-msg{color:#344054;word-break:break-word}.hidden{display:none!important}.lan-wake-dark-page .lw-page-tabs,.lan-wake-dark-page .lw-sched-table,.lan-wake-dark-page .lw-sched-empty,.lan-wake-dark-page .lw-sched-toolbar input,.lan-wake-dark-page .lw-sched-toolbar select,.lan-wake-dark-page .lw-rule-box,.lan-wake-dark-page .lw-option-box,.lan-wake-dark-page .lw-log-body{background:var(--ls-panel)!important;border-color:var(--ls-border)!important;color:#e5e7eb!important}.lan-wake-dark-page .lw-sched-head{background:var(--ls-panel-soft)!important;color:#CCCCCC!important}.lan-wake-dark-page .lw-sched-title,.lan-wake-dark-page .lw-sched-next-main,.lan-wake-dark-page .lw-sched-group-title,.lan-wake-dark-page .lw-form-section-title{color:#CCCCCC!important}.lan-wake-dark-page .lw-sched-device-name,.lan-wake-dark-page .lw-sched-rule-main,.lan-wake-dark-page .lw-log-msg,.lan-wake-dark-page .lw-sched-summary-text,.lan-wake-dark-page .lw-sched-status-sub,.lan-wake-dark-page .lw-sched-next-sub,.lan-wake-dark-page .lw-sched-rule-sub,.lan-wake-dark-page .lw-sched-device-ip{color:#b8c0cc!important}.lan-wake-dark-page .lw-sched-row{border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-sched-row.is-paused{background:rgba(255,255,255,.10)!important}.lan-wake-dark-page .lw-sched-badge{background:rgba(245,158,11,.14)!important;border-color:rgba(245,158,11,.4)!important;color:#fbbf24!important}.lan-wake-dark-page .lw-day-chip span{background:var(--ls-panel-soft)!important;border-color:var(--ls-border)!important;color:#e5e7eb!important}.lan-wake-dark-page .lw-day-chip input:checked+span{background:#4f46e5!important;border-color:#4f46e5!important;color:#fff!important}.lan-wake-dark-page .lw-switch-ui{background:rgba(255,255,255,.3)!important}.lan-wake-dark-page .lw-switch input:checked+.lw-switch-ui{background:#4f46e5!important}.lan-wake-dark-page .lw-log-line{border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-sched-empty h3{color:#CCCCCC!important}.lan-wake-dark .lw-sched-toolbar input,.lan-wake-dark .lw-sched-toolbar select{background:var(--ls-panel-soft)!important;color:#e5e7eb!important;border-color:var(--ls-border)!important}@media (max-width:1100px){.lw-sched-toolbar{grid-template-columns:1fr 1fr}.lw-sched-search{grid-column:1/-1}.lw-sched-toolbar-actions{justify-content:flex-start}.lw-sched-row{grid-template-columns:minmax(200px,1.8fr) 1fr 1fr;row-gap:8px}.lw-sched-head>div:nth-child(4),.lw-sched-head>div:nth-child(5),.lw-sched-head>div:nth-child(6){display:none}.lw-sched-next,.lw-sched-status-col,.lw-sched-actions{grid-column:auto}.lw-sched-actions{justify-content:flex-start}}@media (max-width:760px){.lw-sched-row{grid-template-columns:1fr}.lw-sched-head{display:none}.lw-sched-actions{justify-content:flex-start}.lw-page-tabs{width:100%;box-sizing:border-box}.lw-page-tab{flex:1;justify-content:center}.lw-sched-toolbar{grid-template-columns:1fr}.lw-rule-grid,.lw-option-grid{grid-template-columns:1fr}.lw-sched-enabled{position:static!important}}' +
	'.lw-sched-group-head{padding:0 2px 8px}.lw-sched-group-count{color:#6f67e0;background:#f2f0ff;border-radius:20px;padding:3px 9px;font-size:11.5px}.lw-sched-page .lw-stat{padding:18px;min-height:78px;border-radius:10px;border-color:#dfe5ef;box-shadow:0 6px 18px rgba(15,23,42,.05)}.lw-sched-page .lw-stat-icon{width:48px;height:48px;border-radius:12px}.lw-sched-page .lw-stat-label{font-size:12.5px;color:#667085;margin-bottom:6px}.lw-sched-page .lw-stat-value{font-size:26px}.lw-task-list{display:flex;flex-direction:column;gap:10px}.lw-task{position:relative;display:grid;grid-template-columns:92px minmax(0,1fr) 168px 118px 46px 218px;gap:16px;align-items:center;background:#fff;border:1px solid #e6eaf3;border-radius:10px;padding:13px 16px;overflow:hidden;transition:box-shadow .18s ease,transform .18s ease}.lw-task:before{content:\"\";position:absolute;left:0;top:0;bottom:0;width:3px;background:#dfe6f2}.lw-task.is-online:before{background:#00966B}.lw-task.is-once:before{background:#F1A429}.lw-task.is-paused:before{background:#c8cedb}.lw-task:hover{transform:translateY(-1px);box-shadow:0 12px 28px rgba(15,23,42,.07)}.lw-task.is-paused{opacity:.72;background:#fbfcfe}.lw-task-time{border-right:1px solid #eef1f7;padding-right:14px}.lw-task-time b{display:block;font-size:23px;font-weight:800;color:#101828;line-height:1.1}.lw-task-time span{display:inline-block;margin-top:6px;font-size:11px;color:#6f67e0;background:#f3f1ff;border-radius:5px;padding:2px 6px;font-weight:700}.lw-task.is-once .lw-task-time span{color:#b45309;background:#fff7ed}.lw-task.is-paused .lw-task-time span{color:#98a2b3;background:#f2f4f7}.lw-task-main{min-width:0}.lw-task-title{display:flex;align-items:center;gap:8px;margin-bottom:6px;min-width:0}.lw-task-ico{width:30px;height:30px;border-radius:50%;background:#f1f4fb;color:#5b6475;display:inline-flex;align-items:center;justify-content:center;flex:0 0 30px}.lw-task-ico .lw-svg-icon{width:17px;height:17px}.lw-task-ico.online{background:rgba(0,150,107,.10);color:#00966B}.lw-task-ico.once{background:rgba(241,164,41,.14);color:#c47a00}.lw-task-name{font-size:15.5px;font-weight:800;color:#101828;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lw-task-sub{margin-top:5px;font-size:12px;color:#98a2b3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lw-task-rule{margin-top:5px;font-size:12px;color:#667085;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lw-task-lbl{display:block;font-size:11px;color:#98a2b3;margin-bottom:4px}.lw-task-next b{font-size:14px;color:#1f2a44;font-weight:800}.lw-task-hint{display:block;margin-top:3px;font-size:11px;color:#98a2b3}.lw-task-last{line-height:1.5}.lw-task-pill{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;border-radius:5px;padding:3px 7px}.lw-task-dot{width:6px;height:6px;border-radius:50%;background:currentColor;display:inline-block}.lw-task-pill.success{color:#00805f;background:#e8f7f1}.lw-task-pill.failed{color:#b42318;background:#fef3f2}.lw-task-pill.skipped,.lw-task-pill.paused{color:#667085;background:#f2f4f7}.lw-task-pill.idle{color:#b45309;background:#fff7ed}.lw-task-pill.pending{color:#155eef;background:#eff4ff}.lw-task-switch{width:40px;height:22px}.lw-task-switch .lw-switch-ui{width:40px;height:22px;border-radius:12px}.lw-task-switch .lw-switch-ui:after{width:18px;height:18px}.lw-task-switch input:checked+.lw-switch-ui{background:#6f67e0}.lw-task-switch input:checked+.lw-switch-ui:after{transform:translateX(18px)}.lw-task-actions{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}.lw-task-actions .btn{padding:6px 8px!important;font-size:12px;border-radius:6px;white-space:nowrap}@media (max-width:1180px){.lw-task{grid-template-columns:78px minmax(0,1fr) 148px 104px 42px 206px;gap:12px}.lw-task-actions .btn{padding:6px 8px!important}}@media (max-width:980px){.lw-task{grid-template-columns:72px minmax(0,1fr) 146px 42px 206px}.lw-task-last{display:none}}@media (max-width:760px){.lw-task{grid-template-columns:1fr;gap:8px}.lw-task-time{border-right:0;padding-right:0;display:flex;align-items:center;gap:10px}.lw-task-time b{font-size:20px}.lw-task-time span{margin-top:0}.lw-task-actions{justify-content:flex-start}}' +
	'.lan-wake-dark-page .lw-task{background:var(--ls-panel)!important;border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-task.is-paused{background:rgba(255,255,255,.10)!important}.lan-wake-dark-page .lw-task-time{border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-task-time b,.lan-wake-dark-page .lw-task-name{color:#CCCCCC!important}.lan-wake-dark-page .lw-task-sub,.lan-wake-dark-page .lw-task-rule,.lan-wake-dark-page .lw-task-lbl,.lan-wake-dark-page .lw-task-hint{color:#b8c0cc!important}.lan-wake-dark-page .lw-task-next b{color:#e5e7eb!important}.lan-wake-dark-page .lw-task-actions .btn{background:var(--ls-panel-soft)!important;color:#e5e7eb!important;border-color:var(--ls-border)!important}' +
	'.lw-head-row{display:flex;align-items:center;justify-content:space-between;gap:16px;background:#fff;border-radius:8px;padding:14px 22px;box-shadow:0 8px 18px rgba(15,23,42,.08)}.lw-head h2{width:auto;background:transparent;padding:0;box-shadow:none;font-size:26px;line-height:1.2}.lw-page-tabs{margin-top:0}@media (max-width:760px){.lw-head-row{flex-direction:column;align-items:stretch;padding:14px 16px}.lw-page-tabs{width:100%}}' +
	'.lan-wake{max-width:1440px}.lw-sched-toolbar{grid-template-columns:minmax(240px,420px) 154px 190px minmax(0,1fr) auto;justify-content:start}.lw-sched-spacer{min-width:0}.lw-task-last-link{cursor:pointer;border-radius:6px;transition:background .16s ease}.lw-task-last-link:hover{background:#f8fafc}.lw-task-actions .btn{padding:6px 10px!important}@media (max-width:1180px){.lw-sched-toolbar{grid-template-columns:minmax(200px,1fr) 150px 180px auto}.lw-sched-spacer{display:none}}@media (max-width:760px){.lw-sched-toolbar{grid-template-columns:1fr}.lw-sched-toolbar-actions{grid-column:auto}}' +
	'.lan-wake{max-width:1280px!important;font-size:13px!important}.lan-wake .lw-head{margin-bottom:18px!important}.lan-wake .lw-head-row{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:16px!important;min-height:72px!important;box-sizing:border-box!important;padding:15px 22px!important;border-radius:6px!important;box-shadow:0 8px 18px rgba(15,23,42,.10)!important}.lan-wake .lw-head h2{width:auto!important;background:transparent!important;padding:0!important;box-shadow:none!important;margin:0!important;font-size:26px!important;font-weight:700!important;line-height:1.2!important;letter-spacing:.2px!important}.lan-wake .lw-page-tabs{margin:0!important;display:flex!important;align-items:center!important;gap:8px!important;border-radius:10px!important;padding:5px!important;box-shadow:none!important}.lan-wake .lw-page-tab{height:38px!important;padding:0 18px!important;border:0!important;border-radius:8px!important;font-size:13px!important;font-weight:700!important;display:inline-flex!important;align-items:center!important;gap:7px!important;box-shadow:none!important}.lan-wake .lw-page-tab-count{min-width:19px!important;height:19px!important;padding:0 5px!important;border-radius:10px!important;font-size:11px!important;font-weight:700!important}' +
	'.lan-wake .lw-sched-toolbar{display:flex!important;align-items:center!important;gap:10px!important;margin:18px 0 16px!important}.lan-wake .lw-sched-search{position:relative!important;flex:0 0 300px!important;width:300px!important}.lan-wake .lw-sched-toolbar>select{flex:0 0 148px!important;width:148px!important;height:44px!important;min-height:44px!important;box-sizing:border-box!important;border-radius:8px!important;padding:0 12px!important}.lan-wake .lw-sched-toolbar-actions{margin-left:auto!important;display:flex!important;gap:8px!important;justify-content:flex-end!important}.lan-wake .lw-sched-toolbar-actions .btn{height:44px!important;min-height:44px!important;padding:0 16px!important;border-radius:8px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-size:13px!important;font-weight:600!important}' +
	'.lan-wake .lw-sched-page .lw-stats{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:14px!important;margin:0 0 20px!important}.lan-wake .lw-sched-page .lw-stat{min-height:82px!important;box-sizing:border-box!important;padding:14px 16px!important;gap:14px!important;border-radius:6px!important;box-shadow:0 1px 3px rgba(15,23,42,.04)!important}.lan-wake .lw-sched-page .lw-stat-icon{width:42px!important;height:42px!important;flex:0 0 42px!important;border-radius:10px!important}.lan-wake .lw-sched-page .lw-stat-icon .lw-svg-icon{width:23px!important;height:23px!important}.lan-wake .lw-sched-page .lw-stat-label{font-size:13px!important;font-weight:500!important;margin-bottom:6px!important}.lan-wake .lw-sched-page .lw-stat-value{font-size:24px!important;line-height:1!important;font-weight:700!important}.lan-wake .lw-sched-page .lw-stat-value small{font-size:13px!important;margin-left:4px!important;font-weight:600!important}.lan-wake .lw-sched-page .lw-stat.purple .lw-stat-value{font-size:22px!important}' +
	'.lan-wake .lw-sched-group{margin-bottom:6px!important}.lan-wake .lw-sched-group-head{height:32px!important;margin:6px 2px 8px!important;padding:0!important;display:flex!important;align-items:center!important;gap:10px!important}.lan-wake .lw-sched-group-title{font-size:15px!important;font-weight:800!important}.lan-wake .lw-sched-group-sub{font-size:12px!important;margin-left:0!important}.lan-wake .lw-sched-group-count{margin-left:auto!important;border-radius:20px!important;padding:3px 9px!important;font-size:11.5px!important;font-weight:700!important}' +
	'.lan-wake .lw-task-list{display:flex!important;flex-direction:column!important;gap:10px!important}.lan-wake .lw-task{display:grid!important;grid-template-columns:92px minmax(0,1fr) 168px 118px 40px 210px!important;gap:16px!important;box-sizing:border-box!important;padding:13px 16px!important;border-radius:10px!important}.lan-wake .lw-task:before{width:3px!important;left:0!important;top:0!important;bottom:0!important}.lan-wake .lw-task:hover{transform:translateY(-1px)!important;box-shadow:0 12px 28px rgba(15,23,42,.07)!important}.lan-wake .lw-task.is-paused{opacity:.66!important}.lan-wake .lw-task-time{border-right:1px solid #eef1f7!important;padding-right:14px!important}.lan-wake .lw-task-time b{display:block!important;font-size:23px!important;font-weight:800!important;line-height:1.1!important;letter-spacing:.2px!important}.lan-wake .lw-task-time span{display:inline-block!important;margin-top:6px!important;border-radius:5px!important;padding:2px 6px!important;font-size:11px!important;font-weight:700!important}.lan-wake .lw-task-main{min-width:0!important}.lan-wake .lw-task-title{display:flex!important;align-items:center!important;gap:8px!important;margin-bottom:6px!important;min-width:0!important}.lan-wake .lw-task-ico{width:30px!important;height:30px!important;flex:0 0 30px!important;border-radius:50%!important;display:inline-flex!important;align-items:center!important;justify-content:center!important}.lan-wake .lw-task-ico .lw-svg-icon{width:17px!important;height:17px!important}.lan-wake .lw-task-name{font-size:15.5px!important;font-weight:800!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.lan-wake .lw-sched-chip{border-radius:5px!important;padding:2px 6px!important;font-size:10.5px!important;font-weight:700!important;line-height:1.5!important;white-space:nowrap!important}.lan-wake .lw-task-sub{margin-top:0!important;font-size:12px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.lan-wake .lw-task-rule{margin-top:5px!important;font-size:12px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.lan-wake .lw-task-lbl{display:block!important;font-size:11px!important;margin-bottom:4px!important}.lan-wake .lw-task-next b{font-size:14px!important;font-weight:800!important}.lan-wake .lw-task-hint{display:block!important;margin-top:2px!important;font-size:11px!important}.lan-wake .lw-task-pill{display:inline-flex!important;align-items:center!important;gap:4px!important;border-radius:5px!important;padding:3px 7px!important;font-size:11px!important;font-weight:700!important}.lan-wake .lw-task-dot{width:6px!important;height:6px!important;border-radius:50%!important;background:currentColor!important}.lan-wake .lw-task-switch{width:40px!important;height:22px!important}.lan-wake .lw-task-switch .lw-switch-ui{width:40px!important;height:22px!important;border-radius:12px!important}.lan-wake .lw-task-switch .lw-switch-ui:after{width:18px!important;height:18px!important;left:2px!important;top:2px!important}.lan-wake .lw-task-switch input:checked+.lw-switch-ui:after{transform:translateX(18px)!important}.lan-wake .lw-task-actions{display:flex!important;gap:6px!important;justify-content:flex-end!important;flex-wrap:nowrap!important}.lan-wake .lw-task-actions .btn{height:30px!important;min-height:30px!important;padding:0 9px!important;border-radius:7px!important;font-size:12px!important;white-space:nowrap!important}' +
	'.lan-wake .lw-about{margin-top:18px!important;box-sizing:border-box!important;padding:12px 18px!important;border-radius:6px!important;box-shadow:0 1px 3px rgba(15,23,42,.04)!important}.lan-wake .lw-about-title{font-size:13px!important;font-weight:800!important}.lan-wake .lw-about-body{align-items:center!important}.lan-wake .lw-about-left{font-size:12px!important;line-height:1.7!important}.lan-wake .lw-about-right{font-size:12px!important;white-space:nowrap!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-head-row{background:#fff!important;border:1px solid #e8ecf4!important;color:#344054!important}.lan-wake:not(.lan-wake-dark) .lw-head h2{color:#1f1b4d!important}.lan-wake:not(.lan-wake-dark) .lw-page-tabs{background:#f4f5fa!important;border:0!important}.lan-wake:not(.lan-wake-dark) .lw-page-tab{background:transparent!important;color:#475467!important}.lan-wake:not(.lan-wake-dark) .lw-page-tab.active{background:#6f67e0!important;color:#fff!important;box-shadow:0 5px 12px rgba(111,103,224,.3)!important}.lan-wake:not(.lan-wake-dark) .lw-page-tab-count{background:#e7e9f4!important;color:#6f67e0!important}.lan-wake:not(.lan-wake-dark) .lw-page-tab.active .lw-page-tab-count{background:rgba(255,255,255,.22)!important;color:#fff!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-sched-toolbar input,.lan-wake:not(.lan-wake-dark) .lw-sched-toolbar select{background:#fff!important;border:1px solid #d7deea!important;color:#344054!important;box-shadow:none!important}.lan-wake:not(.lan-wake-dark) .lw-sched-toolbar-actions .btn{background:#fff!important;border:1px solid #d7deea!important;color:#1f2a44!important}.lan-wake:not(.lan-wake-dark) .lw-sched-toolbar-actions .cbi-button-positive{background:#155eef!important;border-color:#155eef!important;color:#fff!important;box-shadow:0 6px 14px rgba(21,94,239,.18)!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat{background:#fff!important;border:1px solid #d9e0ea!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat-icon{background:#155eef!important;color:#fff!important;box-shadow:0 10px 18px rgba(21,94,239,.16)!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat.green .lw-stat-icon{background:#059669!important;box-shadow:0 10px 18px rgba(5,150,105,.14)!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat.orange .lw-stat-icon{background:#f59e0b!important;box-shadow:0 10px 18px rgba(245,158,11,.14)!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat.red .lw-stat-icon{background:#ef4444!important;box-shadow:0 10px 18px rgba(239,68,68,.14)!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat.purple .lw-stat-icon{background:#6f67e0!important;box-shadow:0 10px 18px rgba(111,103,224,.18)!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat-label{color:#344054!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat-value{color:#1f1b4d!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat.green .lw-stat-value{color:#00805f!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat.purple .lw-stat-value{color:#5b42f3!important}.lan-wake:not(.lan-wake-dark) .lw-sched-page .lw-stat-value small{color:#667085!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-sched-group-title{color:#1f1b4d!important}.lan-wake:not(.lan-wake-dark) .lw-sched-group-sub{color:#98a2b3!important}.lan-wake:not(.lan-wake-dark) .lw-sched-group-count{color:#6f67e0!important;background:#f2f0ff!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-task{background:#fff!important;border:1px solid #e6eaf3!important}.lan-wake:not(.lan-wake-dark) .lw-task:before{background:#dfe6f2!important}.lan-wake:not(.lan-wake-dark) .lw-task.is-online:before{background:#00966B!important}.lan-wake:not(.lan-wake-dark) .lw-task.is-once:before{background:#F1A429!important}.lan-wake:not(.lan-wake-dark) .lw-task.is-paused:before{background:#c8cedb!important}.lan-wake:not(.lan-wake-dark) .lw-task.is-paused{background:#fbfcfe!important}.lan-wake:not(.lan-wake-dark) .lw-task-time b{color:#1f1b4d!important}.lan-wake:not(.lan-wake-dark) .lw-task-time span{color:#6f67e0!important;background:#f3f1ff!important}.lan-wake:not(.lan-wake-dark) .lw-task.is-once .lw-task-time span{color:#b45309!important;background:#fff7ed!important}.lan-wake:not(.lan-wake-dark) .lw-task.is-paused .lw-task-time span{color:#98a2b3!important;background:#f2f4f7!important}.lan-wake:not(.lan-wake-dark) .lw-task-ico{background:#f1f4fb!important;color:#5b6475!important}.lan-wake:not(.lan-wake-dark) .lw-task-ico.online{background:rgba(0,150,107,.10)!important;color:#00966B!important}.lan-wake:not(.lan-wake-dark) .lw-task-ico.once{background:rgba(241,164,41,.14)!important;color:#c47a00!important}.lan-wake:not(.lan-wake-dark) .lw-task-name{color:#101828!important}.lan-wake:not(.lan-wake-dark) .lw-task-sub{color:#98a2b3!important}.lan-wake:not(.lan-wake-dark) .lw-task-rule{color:#667085!important}.lan-wake:not(.lan-wake-dark) .lw-task-lbl,.lan-wake:not(.lan-wake-dark) .lw-task-hint{color:#98a2b3!important}.lan-wake:not(.lan-wake-dark) .lw-task-next b{color:#1f2a44!important}.lan-wake:not(.lan-wake-dark) .lw-task-pill.success{color:#00805f!important;background:#e8f7f1!important}.lan-wake:not(.lan-wake-dark) .lw-task-pill.failed{color:#b42318!important;background:#fef3f2!important}.lan-wake:not(.lan-wake-dark) .lw-task-pill.skipped,.lan-wake:not(.lan-wake-dark) .lw-task-pill.paused{color:#667085!important;background:#f2f4f7!important}.lan-wake:not(.lan-wake-dark) .lw-task-pill.idle{color:#b45309!important;background:#fff7ed!important}.lan-wake:not(.lan-wake-dark) .lw-task-pill.pending{color:#155eef!important;background:#eff4ff!important}.lan-wake:not(.lan-wake-dark) .lw-task-switch .lw-switch-ui{background:#d7deea!important}.lan-wake:not(.lan-wake-dark) .lw-task-switch input:checked+.lw-switch-ui{background:#6f67e0!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-task-actions .btn{background:#fff!important;border:1px solid #d7deea!important;color:#1f2a44!important}.lan-wake:not(.lan-wake-dark) .lw-task-actions .lw-wake-btn{border-color:#b7e4d3!important;color:#00805f!important;background:#fbfffd!important}.lan-wake:not(.lan-wake-dark) .lw-task-actions .lw-sched-del{border-color:#fecaca!important;color:#b42318!important;background:#fffafa!important}' +
	'.lan-wake:not(.lan-wake-dark) .lw-about{background:#fff!important;border:1px solid #d9e0ea!important}.lan-wake:not(.lan-wake-dark) .lw-about-title,.lan-wake:not(.lan-wake-dark) .lw-about-left,.lan-wake:not(.lan-wake-dark) .lw-about-right{color:#344054!important}.lan-wake:not(.lan-wake-dark) .lw-about a,.lan-wake:not(.lan-wake-dark) .lw-about-linklike{color:#6f67e0!important}' +
	'@media (max-width:1180px){.lan-wake .lw-task{grid-template-columns:78px minmax(0,1fr) 148px 104px 40px 206px!important;gap:12px!important}.lan-wake .lw-sched-toolbar>select{flex-basis:140px!important;width:140px!important}}@media (max-width:980px){.lan-wake .lw-task{grid-template-columns:72px minmax(0,1fr) 146px 40px 206px!important}.lan-wake .lw-task-last{display:none!important}.lan-wake .lw-sched-page .lw-stats{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media (max-width:760px){.lan-wake .lw-sched-toolbar{flex-wrap:wrap!important}.lan-wake .lw-sched-search{flex:1 1 100%!important}.lan-wake .lw-task{grid-template-columns:1fr!important;gap:8px!important}.lan-wake .lw-task-time{border-right:0!important;padding-right:0!important}.lan-wake .lw-task-actions{justify-content:flex-start!important}}' +
	'.lw-log-page .lw-log-diag{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:18px}.lw-log-card{background:#fff;border:1px solid #d9e0ea;border-radius:8px;padding:12px 14px;box-shadow:0 1px 3px rgba(15,23,42,.04)}.lw-log-card-label{font-size:12px;color:#667085;margin-bottom:6px}.lw-log-card-value{font-size:14px;font-weight:800;color:#1f1b4d;word-break:break-all}.lw-log-card.ok .lw-log-card-value{color:#00805f}.lw-log-card.bad .lw-log-card-value{color:#b42318}.lw-log-title{font-size:15px;color:#1f1b4d;font-weight:800;margin:18px 0 10px}' +
	'.lw-log-task-table,.lw-log-table{border:1px solid #e5eaf3;border-radius:10px;background:#fff;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.04)}.lw-log-task-head,.lw-log-task-row{display:grid;grid-template-columns:1.2fr .6fr .6fr .8fr 1fr 1.6fr;gap:10px;padding:9px 14px;border-top:1px solid #eef2f7;font-size:12px;align-items:center}.lw-log-task-head,.lw-log-head{border-top:0;background:#f8fafc;color:#667085;font-weight:800}.lw-log-task-row span,.lw-log-msg,.lw-log-task{overflow:hidden;text-overflow:ellipsis}.lw-log-task-empty{grid-column:1/-1;color:#98a2b3;text-align:center;padding:18px}' +
	'.lw-log-toolbar{display:flex;align-items:center;gap:10px;margin-bottom:12px}.lw-log-toolbar input,.lw-log-toolbar select{height:42px;min-height:42px;box-sizing:border-box;border:1px solid #d7deea;border-radius:8px;background:#fff;color:#344054;padding:0 12px}.lw-log-toolbar select{width:150px}.lw-log-toolbar input{flex:0 0 300px}.lw-log-count{color:#667085;font-size:12px}.lw-log-toolbar .btn{margin-left:auto;height:42px}.lw-log-hint{color:#98a2b3;font-size:12px;margin-top:10px}.lw-log-head,.lw-log-line{display:grid;grid-template-columns:170px 80px 140px minmax(0,1fr);gap:10px;padding:9px 14px;border-top:1px solid #eef2f7;font-size:12px;align-items:center}.lw-log-line:first-of-type{border-top:0}.lw-log-time{color:#98a2b3;font-family:ui-monospace,SFMono-Regular,Consolas,monospace}.lw-log-level{font-weight:800;text-transform:uppercase}.lw-log-task{color:#155eef;font-family:ui-monospace,SFMono-Regular,Consolas,monospace}.lw-log-msg{color:#344054;word-break:break-word}.lw-log-ok .lw-log-level{color:#00805f}.lw-log-fail .lw-log-level,.lw-log-error .lw-log-level{color:#b42318}.lw-log-skip .lw-log-level,.lw-log-warn .lw-log-level{color:#b45309}.lw-log-retry .lw-log-level{color:#6f67e0}.lw-log-wake .lw-log-level{color:#155eef}.lw-log-empty{padding:40px 16px;text-align:center;color:#667085}.lw-log-empty h3{margin:0 0 8px;color:#1f1b4d}.lw-log-empty p{margin:0}' +
	'.lan-wake-dark-page .lw-log-card,.lan-wake-dark-page .lw-log-task-table,.lan-wake-dark-page .lw-log-table{background:var(--ls-panel)!important;border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-log-card-label,.lan-wake-dark-page .lw-log-count,.lan-wake-dark-page .lw-log-hint{color:#b8c0cc!important}.lan-wake-dark-page .lw-log-card-value,.lan-wake-dark-page .lw-log-title,.lan-wake-dark-page .lw-log-empty h3{color:#e5e7eb!important}.lan-wake-dark-page .lw-log-head,.lan-wake-dark-page .lw-log-task-head{background:var(--ls-panel-soft)!important;color:#CCCCCC!important}.lan-wake-dark-page .lw-log-line,.lan-wake-dark-page .lw-log-task-row{border-color:var(--ls-border)!important}.lan-wake-dark-page .lw-log-msg,.lan-wake-dark-page .lw-log-task{color:#d0d5dd!important}@media (max-width:1100px){.lw-log-diag{grid-template-columns:repeat(2,minmax(0,1fr))!important}.lw-log-toolbar input{flex:1 1 auto}.lw-log-head,.lw-log-line{grid-template-columns:140px 70px 110px minmax(0,1fr)}}@media (max-width:760px){.lw-log-diag{grid-template-columns:1fr!important}.lw-log-toolbar{flex-wrap:wrap}.lw-log-toolbar .btn{margin-left:0}.lw-log-head{display:none}.lw-log-line{grid-template-columns:1fr;gap:4px}.lw-log-task-head{display:none}.lw-log-task-row{grid-template-columns:1fr;gap:4px}}'
}

return view.extend({
	load: function() {
		return loadData();
	},

		render: function(data) {
		var root = E('div');
		if (!data.ok) {
			renderBackendLoading(root, data.error);
			return root;
		}
		applyLoadedData(data);
		renderBody(root);
		startTimers(root);
		if (!state.initialCheckDone && state.devices.length && state.settings.auto_check !== '0') {
			state.initialCheckDone = true;
			window.setTimeout(function() { refreshStatus(root, null); }, 0);
		}
		return root;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});























