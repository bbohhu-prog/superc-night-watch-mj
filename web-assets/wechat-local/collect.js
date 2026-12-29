// Run with osascript -l JavaScript. Only counts leave this process.
const GROUP = '【内部】超级交子助教团队'
const LIMIT = 50
const clock = /^(?:(?:昨天|今天|前天|星期[一二三四五六日天]|周[一二三四五六日天]|(?:\d{4}年)?\d{1,2}月\d{1,2}日)\s*)?(?:上午|下午|晚上|凌晨|中午|早上)?\s*\d{1,2}:\d{2}$/
const messages = rows => rows.filter(r => !clock.test(r))
function check(ok, code) { if (!ok) throw Error(code) }

// Rows are newest first. Never deduplicate on text alone.
function overlaps(left, right, min) {
    const matches = []
    for (let n = min; n <= Math.min(left.length, right.length); n++) {
        if (left.slice(-n).every((r, i) => r === right[i])) matches.push(n)
    }
    return matches
}
function append(rows, page) {
    const sizes = rows.length ? overlaps(rows, page, 2) : [0]
    check(sizes.length === 1, sizes.length ? 'ambiguous' : 'gap')
    let count = messages(rows).length
    for (const r of page.slice(sizes[0])) {
        if (count === LIMIT) break
        rows.push(r)
        if (!clock.test(r)) count++
    }
    return count
}
function delta(before, after) {
    const sizes = overlaps(after, before, 3)
    check(sizes.length === 1, 'uncertain_delta')
    return after.slice(0, after.length - sizes[0])
}

function run(args) {
    ObjC.import('CoreGraphics')
    const p = Application('System Events').processes.whose({bundleIdentifier:'com.tencent.xinWeChat'})[0]
    const w = p.windows.whose({name:'微信'})[0]
    const s = w.groups[0].splitterGroups[0].groups[1].splitterGroups[0]
    const list = s.splitterGroups[0].lists[0]
    const target = () => s.staticTexts[0].value() === GROUP + '(13)'
    let frame, moved = false, stage = 0, progress = 0
    const report = {}
    function selectGroup() {
        const a = s.textAreas[0]
        check(p.frontmost() && p.windows[0].name() === '微信' && a.title() === '搜索' && !a.value(), 'search_busy')
        a.focused = true
        delay(.3)
        check(a.focused() && p.frontmost() && !a.value(), 'focus')
        a.value = GROUP
        delay(1.6)
        const results = p.windows[0].lists[0].uiElements
        const hit = results[1]
        check(results[0].title().includes('群聊') && hit.title() === GROUP && hit.size()[1] === 64, 'no_match')
        check(results.length === 2 || results[2].size()[1] === 32, 'multiple_results')
        const [x,y] = hit.position()
        check(a.value() === GROUP && p.frontmost() && hit.title() === GROUP, 'focus')
        for (const k of [1,2]) {
            $.CGEventPost(0,$.CGEventCreateMouseEvent(null,k,$.CGPointMake(x+115,y+24),0))
        }
        delay(1.4)
    }
    function guard() {
        for (let i=0; i<20 && !p.frontmost(); i++) delay(.5)
        check(p.frontmost() && p.windows[0].name() === '微信', 'focus')
        check(target(), 'wrong_group')
        check(list.position().concat(list.size()).join() === frame.join(), 'resized')
    }
    function scroll(amount) {
        guard()
        const e = $.CGEventCreate(null)
        $.CGEventSetType(e, 22)
        $.CGEventSetLocation(e, $.CGPointMake(frame[0]+frame[2]/2, frame[1]+frame[3]/2))
        $.CGEventSetIntegerValueField(e, 11, amount)
        $.CGEventSetIntegerValueField(e, 96, amount*10)
        $.CGEventPost(0, e)
        moved = true
    }
    function bottom() {
        let previous = ''
        for (let i=0; i<55; i++) {
            for (let j=0; j<4; j++) {
                scroll(-9000)
                delay(.08)
            }
            delay(.24)
            guard()
            const positions = list.uiElements.position().slice(-4)
            const end = JSON.stringify(positions)
            if (positions.length && positions[positions.length-1][0] === frame[0] && end === previous) {
                moved = false
                return
            }
            previous = end
        }
        throw Error('bottom_unconfirmed')
    }
    function page(rows) {
        guard()
        const pos = list.uiElements.position()
        const result = [], remaining = LIMIT - messages(rows).length
        if (pos.length <= 50 && pos.filter(pt=>pt[0]===frame[0]).length <= remaining) {
            const titles = list.uiElements.title().filter(Boolean).reverse()
            guard()
            check(titles.length, 'empty')
            return titles
        }
        let possible = rows.map((_,i)=>i).slice(0,-1)
        for (let j=pos.length-1; j>=0; j--) {
            if (pos[j][0] !== frame[0]) continue
            const value = list.uiElements[j].title()
            if (!value) continue
            const offset = result.length
            result.push(value)
            if (rows.length) {
                possible = possible.filter(i => i+offset >= rows.length || rows[i+offset] === value)
                check(possible.length, 'gap')
            }
            const start = rows.length ? rows.length - possible[0] : 0
            if (possible.length <= 1 && messages(result.slice(start)).length >= remaining) break
        }
        guard()
        check(result.length, 'empty')
        return result
    }
    function scan() {
        stage++
        progress = 0
        bottom()
        const rows = []
        for (let i=0; i<90; i++) {
            progress = append(rows, page(rows))
            if (progress === LIMIT) {
                report['round'+stage] = {candidates:progress, timeLabels:rows.length-progress, pages:i+1, distinct: new Set(messages(rows)).size}
                return rows
            }
            scroll(400)
            delay(.12)
            scroll(400)
            delay(.44)
        }
        throw Error('page_limit')
    }
    try {
        check(target() || args[0] === 'select', 'wrong_group')
        p.frontmost = true
        w.actions.byName('AXRaise').perform()
        delay(.4)
        if (!target() && args[0] === 'select') selectGroup()
        check(target(), 'wrong_group')
        frame = list.position().concat(list.size())
        const a = scan(), b = scan()
        report.sameRows = JSON.stringify(a) === JSON.stringify(b)
        report.newCandidates = delta(messages(a), messages(b)).length
    } catch(e) {
        report.stop = /^[a-z_]+$/.test(e.message) ? e.message : 'accessibility_error'
        report.line = Number(e.line)
        report.code = Number(e.errorNumber)
        report.stage = stage
        report.progress = progress
    } finally {
        if (moved && report.stop !== 'focus') {
            try { bottom() } catch (_) { report.restoreFailed = true }
        } else if (moved) report.restoreFailed = true
    }
    return JSON.stringify(report)
}
if (typeof module !== 'undefined') module.exports = {append, delta, messages}
