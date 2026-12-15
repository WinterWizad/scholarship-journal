/**
 * Calendar View - Deadline visualization
 */

const CalendarView = (function() {
    // Generate month view data
    function getMonthView(year, month, opportunities) {
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDay = firstDay.getDay(); // 0 = Sunday
        const daysInMonth = lastDay.getDate();
        
        // Group opportunities by deadline date
        const byDate = {};
        opportunities.forEach(opp => {
            if (!opp.deadline) return;
            const d = opp.deadline.split('T')[0]; // YYYY-MM-DD
            if (!byDate[d]) byDate[d] = [];
            byDate[d].push(opp);
        });

        const weeks = [];
        let week = [];
        
        // Empty cells before month start
        for (let i = 0; i < startDay; i++) {
            week.push({ empty: true });
        }
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const opps = byDate[dateStr] || [];
            const isToday = dateStr === new Date().toISOString().split('T')[0];
            
            week.push({ day, dateStr, opps, isToday, currentMonth: true });
            
            if (week.length === 7) {
                weeks.push(week);
                week = [];
            }
        }
        
        // Fill remaining
        while (week.length < 7) {
            week.push({ empty: true });
        }
        if (week.length) weeks.push(week);
        
        return { weeks, year, month, monthName: firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) };
    }

    // Get upcoming deadlines (next N days)
    function getUpcoming(opportunities, days = 30) {
        const today = new Date();
        today.setHours(0,0,0,0);
        const cutoff = new Date(today);
        cutoff.setDate(cutoff.getDate() + days);
        
        return opportunities
            .filter(o => o.deadline && o.deadlineStatus !== 'past')
            .map(o => ({
                ...o,
                daysLeft: Math.ceil((new Date(o.deadline + 'T00:00:00') - today) / (1000*60*60*24))
            }))
            .filter(o => o.daysLeft >= 0 && o.daysLeft <= days)
            .sort((a, b) => a.daysLeft - b.daysLeft);
    }

    // Generate ICS calendar file
    function generateICS(opportunities) {
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Scholarship CMS//EN',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH'
        ];
        
        opportunities.forEach(opp => {
            if (!opp.deadline || opp.deadlineStatus === 'past') return;
            const dt = opp.deadline.replace(/-/g, '');
            const uid = `${opp.id}@scholarship-cms`;
            lines.push(
                'BEGIN:VEVENT',
                `UID:${uid}`,
                `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
                `DTSTART;VALUE=DATE:${dt}`,
                `SUMMARY:${opp.title} - ${opp.provider}`,
                `DESCRIPTION:${(opp.summary || opp.coverage || '').replace(/\n/g, '\\n')}\\n\\nApply: ${opp.url || 'N/A'}`,
                `URL:${opp.url || ''}`,
                'END:VEVENT'
            );
        });
        
        lines.push('END:VCALENDAR');
        return lines.join('\r\n');
    }

    // Download ICS
    function downloadICS(opportunities, filename = 'scholarship-deadlines.ics') {
        const ics = generateICS(opportunities);
        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    return {
        getMonthView,
        getUpcoming,
        generateICS,
        downloadICS
    };
})();

window.CalendarView = CalendarView;