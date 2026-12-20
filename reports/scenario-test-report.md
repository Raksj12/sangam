# Sangam Scenario Model Test Report

- Run date: 2026-12-14T11:09:31.572Z
- Finished: 2026-12-14T11:09:32.146Z
- Duration: 574 ms
- Test environment: isolated temporary SQLite database and ephemeral local HTTP server
- Test data: synthetic profiles only; no persistent member data used
- Scenario cases: 290
- Passed: 290
- Failed: 0
- Requests issued: 375

## Results by area

| Area | Cases | Passed | Failed |
| --- | ---: | ---: | ---: |
| preferences | 100 | 100 | 0 |
| profile-validation | 100 | 100 | 0 |
| discovery-search | 50 | 50 | 0 |
| visibility | 20 | 20 | 0 |
| blocking | 20 | 20 | 0 |

## Scenario coverage

- Preference age-range acceptance and rejection, including bounds, reversed ranges, and non-integer values.
- Profile field length boundaries and invariant that returned profile visibility stays private.
- Authenticated discovery search across names, locations, education, work, languages, and interests; non-matches and private-field exclusion.
- Repeated opt-in/opt-out visibility transitions and their effect on discovery.
- Repeated block/unblock cycles, verifying mutual discovery suppression and restoration.

## Failures

- None.

## Case-by-case results

| # | Area | Scenario | Result | Expected | Actual |
| ---: | --- | --- | --- | --- | --- |
| 1 | preferences | valid age range 18-18 | PASS | HTTP 200 | HTTP 200 |
| 2 | preferences | valid age range 19-20 | PASS | HTTP 200 | HTTP 200 |
| 3 | preferences | valid age range 20-22 | PASS | HTTP 200 | HTTP 200 |
| 4 | preferences | valid age range 21-24 | PASS | HTTP 200 | HTTP 200 |
| 5 | preferences | valid age range 22-26 | PASS | HTTP 200 | HTTP 200 |
| 6 | preferences | valid age range 23-28 | PASS | HTTP 200 | HTTP 200 |
| 7 | preferences | valid age range 24-30 | PASS | HTTP 200 | HTTP 200 |
| 8 | preferences | valid age range 25-32 | PASS | HTTP 200 | HTTP 200 |
| 9 | preferences | valid age range 26-34 | PASS | HTTP 200 | HTTP 200 |
| 10 | preferences | valid age range 27-36 | PASS | HTTP 200 | HTTP 200 |
| 11 | preferences | valid age range 28-38 | PASS | HTTP 200 | HTTP 200 |
| 12 | preferences | valid age range 29-29 | PASS | HTTP 200 | HTTP 200 |
| 13 | preferences | valid age range 30-31 | PASS | HTTP 200 | HTTP 200 |
| 14 | preferences | valid age range 31-33 | PASS | HTTP 200 | HTTP 200 |
| 15 | preferences | valid age range 32-35 | PASS | HTTP 200 | HTTP 200 |
| 16 | preferences | valid age range 33-37 | PASS | HTTP 200 | HTTP 200 |
| 17 | preferences | valid age range 34-39 | PASS | HTTP 200 | HTTP 200 |
| 18 | preferences | valid age range 35-41 | PASS | HTTP 200 | HTTP 200 |
| 19 | preferences | valid age range 36-43 | PASS | HTTP 200 | HTTP 200 |
| 20 | preferences | valid age range 37-45 | PASS | HTTP 200 | HTTP 200 |
| 21 | preferences | valid age range 38-47 | PASS | HTTP 200 | HTTP 200 |
| 22 | preferences | valid age range 39-49 | PASS | HTTP 200 | HTTP 200 |
| 23 | preferences | valid age range 40-40 | PASS | HTTP 200 | HTTP 200 |
| 24 | preferences | valid age range 41-42 | PASS | HTTP 200 | HTTP 200 |
| 25 | preferences | valid age range 42-44 | PASS | HTTP 200 | HTTP 200 |
| 26 | preferences | valid age range 43-46 | PASS | HTTP 200 | HTTP 200 |
| 27 | preferences | valid age range 44-48 | PASS | HTTP 200 | HTTP 200 |
| 28 | preferences | valid age range 45-50 | PASS | HTTP 200 | HTTP 200 |
| 29 | preferences | valid age range 46-52 | PASS | HTTP 200 | HTTP 200 |
| 30 | preferences | valid age range 47-54 | PASS | HTTP 200 | HTTP 200 |
| 31 | preferences | valid age range 48-56 | PASS | HTTP 200 | HTTP 200 |
| 32 | preferences | valid age range 49-58 | PASS | HTTP 200 | HTTP 200 |
| 33 | preferences | valid age range 50-60 | PASS | HTTP 200 | HTTP 200 |
| 34 | preferences | valid age range 51-51 | PASS | HTTP 200 | HTTP 200 |
| 35 | preferences | valid age range 52-53 | PASS | HTTP 200 | HTTP 200 |
| 36 | preferences | valid age range 53-55 | PASS | HTTP 200 | HTTP 200 |
| 37 | preferences | valid age range 54-57 | PASS | HTTP 200 | HTTP 200 |
| 38 | preferences | valid age range 55-59 | PASS | HTTP 200 | HTTP 200 |
| 39 | preferences | valid age range 56-61 | PASS | HTTP 200 | HTTP 200 |
| 40 | preferences | valid age range 57-63 | PASS | HTTP 200 | HTTP 200 |
| 41 | preferences | valid age range 58-65 | PASS | HTTP 200 | HTTP 200 |
| 42 | preferences | valid age range 59-67 | PASS | HTTP 200 | HTTP 200 |
| 43 | preferences | valid age range 60-69 | PASS | HTTP 200 | HTTP 200 |
| 44 | preferences | valid age range 61-71 | PASS | HTTP 200 | HTTP 200 |
| 45 | preferences | valid age range 62-62 | PASS | HTTP 200 | HTTP 200 |
| 46 | preferences | valid age range 63-64 | PASS | HTTP 200 | HTTP 200 |
| 47 | preferences | valid age range 64-66 | PASS | HTTP 200 | HTTP 200 |
| 48 | preferences | valid age range 65-68 | PASS | HTTP 200 | HTTP 200 |
| 49 | preferences | valid age range 66-70 | PASS | HTTP 200 | HTTP 200 |
| 50 | preferences | valid age range 67-72 | PASS | HTTP 200 | HTTP 200 |
| 51 | preferences | valid age range 68-74 | PASS | HTTP 200 | HTTP 200 |
| 52 | preferences | valid age range 69-76 | PASS | HTTP 200 | HTTP 200 |
| 53 | preferences | valid age range 70-78 | PASS | HTTP 200 | HTTP 200 |
| 54 | preferences | valid age range 71-80 | PASS | HTTP 200 | HTTP 200 |
| 55 | preferences | valid age range 72-82 | PASS | HTTP 200 | HTTP 200 |
| 56 | preferences | valid age range 73-73 | PASS | HTTP 200 | HTTP 200 |
| 57 | preferences | valid age range 74-75 | PASS | HTTP 200 | HTTP 200 |
| 58 | preferences | valid age range 75-77 | PASS | HTTP 200 | HTTP 200 |
| 59 | preferences | valid age range 76-79 | PASS | HTTP 200 | HTTP 200 |
| 60 | preferences | valid age range 77-81 | PASS | HTTP 200 | HTTP 200 |
| 61 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 62 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 63 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 64 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 65 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 66 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 67 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 68 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 69 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 70 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 71 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 72 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 73 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 74 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 75 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 76 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 77 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 78 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 79 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 80 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 81 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 82 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 83 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 84 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 85 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 86 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 87 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 88 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 89 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 90 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 91 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 92 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 93 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 94 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 95 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 96 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 97 | preferences | invalid age boundary case 1 | PASS | HTTP 400 | HTTP 400 |
| 98 | preferences | invalid age boundary case 2 | PASS | HTTP 400 | HTTP 400 |
| 99 | preferences | invalid age boundary case 3 | PASS | HTTP 400 | HTTP 400 |
| 100 | preferences | invalid age boundary case 4 | PASS | HTTP 400 | HTTP 400 |
| 101 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 102 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 103 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 104 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 105 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 106 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 107 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 108 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 109 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 110 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 111 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 112 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 113 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 114 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 115 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 116 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 117 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 118 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 119 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 120 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 121 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 122 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 123 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 124 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 125 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 126 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 127 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 128 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 129 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 130 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 131 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 132 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 133 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 134 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 135 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 136 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 137 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 138 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 139 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 140 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 141 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 142 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 143 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 144 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 145 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 146 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 147 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 148 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 149 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 150 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 151 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 152 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 153 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 154 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 155 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 156 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 157 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 158 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 159 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 160 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 161 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 162 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 163 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 164 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 165 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 166 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 167 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 168 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 169 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 170 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 171 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 172 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 173 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 174 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 175 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 176 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 177 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 178 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 179 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 180 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 181 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 182 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 183 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 184 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 185 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 186 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 187 | profile-validation | education at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 188 | profile-validation | profession over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 189 | profile-validation | languages at 200-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 190 | profile-validation | interests over 400-character limit | PASS | HTTP 400 | HTTP 400 |
| 191 | profile-validation | bio at 600-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 192 | profile-validation | city over 100-character limit | PASS | HTTP 400 | HTTP 400 |
| 193 | profile-validation | state at 50-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 194 | profile-validation | education over 120-character limit | PASS | HTTP 400 | HTTP 400 |
| 195 | profile-validation | profession at 120-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 196 | profile-validation | languages over 200-character limit | PASS | HTTP 400 | HTTP 400 |
| 197 | profile-validation | interests at 400-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 198 | profile-validation | bio over 600-character limit | PASS | HTTP 400 | HTTP 400 |
| 199 | profile-validation | city at 100-character limit | PASS | HTTP 200 | HTTP 200, visibility remains private |
| 200 | profile-validation | state over 50-character limit | PASS | HTTP 400 | HTTP 400 |
| 201 | discovery-search | matching search "Aurora" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 202 | discovery-search | non-matching search "not-a-real-match-1" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 203 | discovery-search | matching search "Scenario" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 204 | discovery-search | non-matching search "not-a-real-match-3" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 205 | discovery-search | matching search "Portland" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 206 | discovery-search | non-matching search "not-a-real-match-5" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 207 | discovery-search | matching search "Oregon" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 208 | discovery-search | non-matching search "not-a-real-match-7" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 209 | discovery-search | matching search "Computer" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 210 | discovery-search | non-matching search "not-a-real-match-9" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 211 | discovery-search | matching search "Engineer" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 212 | discovery-search | non-matching search "not-a-real-match-11" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 213 | discovery-search | matching search "Hindi" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 214 | discovery-search | non-matching search "not-a-real-match-13" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 215 | discovery-search | matching search "English" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 216 | discovery-search | non-matching search "not-a-real-match-15" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 217 | discovery-search | matching search "classical" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 218 | discovery-search | non-matching search "not-a-real-match-17" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 219 | discovery-search | matching search "Hiking" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 220 | discovery-search | non-matching search "not-a-real-match-19" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 221 | discovery-search | matching search "Aurora" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 222 | discovery-search | non-matching search "not-a-real-match-21" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 223 | discovery-search | matching search "Scenario" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 224 | discovery-search | non-matching search "not-a-real-match-23" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 225 | discovery-search | matching search "Portland" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 226 | discovery-search | non-matching search "not-a-real-match-25" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 227 | discovery-search | matching search "Oregon" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 228 | discovery-search | non-matching search "not-a-real-match-27" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 229 | discovery-search | matching search "Computer" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 230 | discovery-search | non-matching search "not-a-real-match-29" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 231 | discovery-search | matching search "Engineer" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 232 | discovery-search | non-matching search "not-a-real-match-31" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 233 | discovery-search | matching search "Hindi" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 234 | discovery-search | non-matching search "not-a-real-match-33" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 235 | discovery-search | matching search "English" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 236 | discovery-search | non-matching search "not-a-real-match-35" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 237 | discovery-search | matching search "classical" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 238 | discovery-search | non-matching search "not-a-real-match-37" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 239 | discovery-search | matching search "Hiking" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 240 | discovery-search | non-matching search "not-a-real-match-39" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 241 | discovery-search | matching search "Aurora" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 242 | discovery-search | non-matching search "not-a-real-match-41" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 243 | discovery-search | matching search "Scenario" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 244 | discovery-search | non-matching search "not-a-real-match-43" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 245 | discovery-search | matching search "Portland" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 246 | discovery-search | non-matching search "not-a-real-match-45" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 247 | discovery-search | matching search "Oregon" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 248 | discovery-search | non-matching search "not-a-real-match-47" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 249 | discovery-search | matching search "Computer" | PASS | 1 result(s) | 1 result(s), private fields excluded |
| 250 | discovery-search | non-matching search "not-a-real-match-49" | PASS | 0 result(s) | 0 result(s), private fields excluded |
| 251 | visibility | visibility toggle 1: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 252 | visibility | visibility toggle 2: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 253 | visibility | visibility toggle 3: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 254 | visibility | visibility toggle 4: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 255 | visibility | visibility toggle 5: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 256 | visibility | visibility toggle 6: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 257 | visibility | visibility toggle 7: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 258 | visibility | visibility toggle 8: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 259 | visibility | visibility toggle 9: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 260 | visibility | visibility toggle 10: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 261 | visibility | visibility toggle 11: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 262 | visibility | visibility toggle 12: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 263 | visibility | visibility toggle 13: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 264 | visibility | visibility toggle 14: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 265 | visibility | visibility toggle 15: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 266 | visibility | visibility toggle 16: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 267 | visibility | visibility toggle 17: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 268 | visibility | visibility toggle 18: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 269 | visibility | visibility toggle 19: opt in | PASS | 1 discoverable result(s) | setting persisted; 1 discoverable result(s) |
| 270 | visibility | visibility toggle 20: opt out | PASS | 0 discoverable result(s) | setting persisted; 0 discoverable result(s) |
| 271 | blocking | block/unblock cycle 1 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 272 | blocking | block/unblock cycle 2 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 273 | blocking | block/unblock cycle 3 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 274 | blocking | block/unblock cycle 4 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 275 | blocking | block/unblock cycle 5 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 276 | blocking | block/unblock cycle 6 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 277 | blocking | block/unblock cycle 7 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 278 | blocking | block/unblock cycle 8 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 279 | blocking | block/unblock cycle 9 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 280 | blocking | block/unblock cycle 10 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 281 | blocking | block/unblock cycle 11 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 282 | blocking | block/unblock cycle 12 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 283 | blocking | block/unblock cycle 13 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 284 | blocking | block/unblock cycle 14 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 285 | blocking | block/unblock cycle 15 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 286 | blocking | block/unblock cycle 16 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 287 | blocking | block/unblock cycle 17 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 288 | blocking | block/unblock cycle 18 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 289 | blocking | block/unblock cycle 19 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |
| 290 | blocking | block/unblock cycle 20 | PASS | profile hidden while blocked and restored after unblock | hidden while blocked; restored after unblock |

## Interpretation

This is a deterministic application-behavior scenario run, not a load, penetration, accessibility, or production-readiness assessment. The scenarios check current local API behavior and do not imply that moderation is staffed or that the service is ready for real member data.
