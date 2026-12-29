// Curated DSA Practice Pack for RelaxKerno — real stdin/expected test suites + starter code.
// Loaded directly into the editor & Tests tab with zero backend dependency.

window.RELAXK_DSA_PACK = [
  {
    id: 'two-sum',
    title: 'Two Sum (Indices)',
    difficulty: 'Easy',
    tags: ['Array', 'HashMap'],
    prompt: 'Input:\nLine 1: n (array size)\nLine 2: n space-separated integers\nLine 3: target integer\n\nOutput: Two 0-based indices i j such that nums[i] + nums[j] == target (or -1 -1).',
    cases: [
      { id: 'ts1', stdin: '4\n2 7 11 15\n9', expected: '0 1' },
      { id: 'ts2', stdin: '3\n3 2 4\n6', expected: '1 2' },
      { id: 'ts3', stdin: '2\n3 3\n6', expected: '0 1' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();

        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) {
                System.out.println(seen.get(need) + " " + i);
                return;
            }
            seen.put(nums[i], i);
        }
        System.out.println("-1 -1");
    }
}
`,
      python: `import sys
data = sys.stdin.read().split()
n = int(data[0])
nums = list(map(int, data[1:1+n]))
target = int(data[1+n])
seen = {}
for i, x in enumerate(nums):
    need = target - x
    if need in seen:
        print(seen[need], i)
        break
    seen[x] = i
else:
    print(-1, -1)
`,
      cpp: `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
    int n, target;
    cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    cin >> target;
    unordered_map<int, int> seen;
    for (int i = 0; i < n; i++) {
        int need = target - nums[i];
        if (seen.count(need)) {
            cout << seen[need] << " " << i << "\\n";
            return 0;
        }
        seen[nums[i]] = i;
    }
    cout << "-1 -1\\n";
    return 0;
}
`,
      javascript: `const lines = [];
while (true) {
  const l = readLine();
  if (!l) break;
  lines.push(l.trim());
}
const n = Number(lines[0]);
const nums = lines[1].split(/\\s+/).map(Number);
const target = Number(lines[2]);
const seen = new Map();
let out = '-1 -1';
for (let i = 0; i < n; i++) {
  const need = target - nums[i];
  if (seen.has(need)) { out = \`\${seen.get(need)} \${i}\`; break; }
  seen.set(nums[i], i);
}
console.log(out);
`,
    },
  },
  {
    id: 'valid-parens',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    tags: ['Stack', 'String'],
    prompt: 'Given a string containing (), {}, [], print true if brackets are balanced and properly nested, else false.',
    cases: [
      { id: 'vp1', stdin: '()[]{}', expected: 'true' },
      { id: 'vp2', stdin: '(]', expected: 'false' },
      { id: 'vp3', stdin: '{[()]}', expected: 'true' },
      { id: 'vp4', stdin: '([)]', expected: 'false' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine().trim() : "";
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') st.push(')');
            else if (c == '{') st.push('}');
            else if (c == '[') st.push(']');
            else if (st.isEmpty() || st.pop() != c) {
                System.out.println("false");
                return;
            }
        }
        System.out.println(st.isEmpty() ? "true" : "false");
    }
}
`,
      python: `s = input().strip()
pairs = {')': '(', ']': '[', '}': '{'}
st = []
ok = True
for ch in s:
    if ch in '([{':
        st.append(ch)
    elif not st or st.pop() != pairs.get(ch):
        ok = False
        break
print("true" if ok and not st else "false")
`,
      javascript: `const s = readLine().trim();
const map = { ')': '(', ']': '[', '}': '{' };
const st = [];
let ok = true;
for (const c of s) {
  if ('([{'.includes(c)) st.push(c);
  else if (!st.length || st.pop() !== map[c]) { ok = false; break; }
}
console.log(ok && !st.length ? 'true' : 'false');
`,
    },
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    tags: ['Array', 'Binary Search'],
    prompt: 'Input:\nLine 1: n\nLine 2: n sorted integers\nLine 3: target\n\nOutput: Index of target (0-based), or -1 if absent.',
    cases: [
      { id: 'bs1', stdin: '6\n-1 0 3 5 9 12\n9', expected: '4' },
      { id: 'bs2', stdin: '6\n-1 0 3 5 9 12\n2', expected: '-1' },
      { id: 'bs3', stdin: '1\n7\n7', expected: '0' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        int target = sc.nextInt();
        int lo = 0, hi = n - 1, ans = -1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == target) { ans = mid; break; }
            if (a[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        System.out.println(ans);
    }
}
`,
      python: `import sys
d = list(map(int, sys.stdin.read().split()))
n, arr, target = d[0], d[1:1+d[0]], d[1+d[0]]
lo, hi, ans = 0, n - 1, -1
while lo <= hi:
    mid = (lo + hi) // 2
    if arr[mid] == target:
        ans = mid
        break
    elif arr[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
print(ans)
`,
      javascript: `const n = Number(readLine().trim());
const arr = readLine().trim().split(/\\s+/).map(Number);
const target = Number(readLine().trim());
let lo = 0, hi = n - 1, ans = -1;
while (lo <= hi) {
  const mid = (lo + hi) >> 1;
  if (arr[mid] === target) { ans = mid; break; }
  if (arr[mid] < target) lo = mid + 1;
  else hi = mid - 1;
}
console.log(ans);
`,
    },
  },
  {
    id: 'max-subarray',
    title: "Maximum Subarray (Kadane's)",
    difficulty: 'Medium',
    tags: ['Array', 'DP'],
    prompt: 'Input:\nLine 1: n\nLine 2: n integers (may include negatives)\n\nOutput: Maximum sum of any non-empty contiguous subarray.',
    cases: [
      { id: 'ms1', stdin: '9\n-2 1 -3 4 -1 2 1 -5 4', expected: '6' },
      { id: 'ms2', stdin: '1\n1', expected: '1' },
      { id: 'ms3', stdin: '3\n-5 -2 -9', expected: '-2' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long cur = sc.nextLong(), best = cur;
        for (int i = 1; i < n; i++) {
            long x = sc.nextLong();
            cur = Math.max(x, cur + x);
            best = Math.max(best, cur);
        }
        System.out.println(best);
    }
}
`,
      python: `import sys
d = list(map(int, sys.stdin.read().split()))
nums = d[1:1+d[0]]
cur = best = nums[0]
for x in nums[1:]:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)
`,
      javascript: `readLine();
const nums = readLine().trim().split(/\\s+/).map(Number);
let cur = nums[0], best = nums[0];
for (let i = 1; i < nums.length; i++) {
  cur = Math.max(nums[i], cur + nums[i]);
  best = Math.max(best, cur);
}
console.log(best);
`,
    },
  },
  {
    id: 'fibonacci-dp',
    title: 'Nth Fibonacci Number',
    difficulty: 'Easy',
    tags: ['DP', 'Math'],
    prompt: 'Given integer n (0 <= n <= 50), output the nth Fibonacci number where F(0)=0, F(1)=1.',
    cases: [
      { id: 'fb1', stdin: '0', expected: '0' },
      { id: 'fb2', stdin: '10', expected: '55' },
      { id: 'fb3', stdin: '25', expected: '75025' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            long next = a + b;
            a = b;
            b = next;
        }
        System.out.println(a);
    }
}
`,
      python: `n = int(input().strip())
a, b = 0, 1
for _ in range(n):
    a, b = b, a + b
print(a)
`,
      javascript: `const n = Number(readLine().trim());
let a = 0, b = 1;
for (let i = 0; i < n; i++) {
  [a, b] = [b, a + b];
}
console.log(a);
`,
    },
  },
  {
    id: 'palindrome',
    title: 'Palindrome Check',
    difficulty: 'Easy',
    tags: ['String', 'Two Pointers'],
    prompt: 'Ignore non-alphanumeric characters and case. Print YES if the string is a palindrome, else NO.',
    cases: [
      { id: 'pl1', stdin: 'A man, a plan, a canal: Panama', expected: 'YES' },
      { id: 'pl2', stdin: 'race a car', expected: 'NO' },
      { id: 'pl3', stdin: 'Madam', expected: 'YES' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";
        String cleaned = s.replaceAll("[^A-Za-z0-9]", "").toLowerCase();
        String rev = new StringBuilder(cleaned).reverse().toString();
        System.out.println(cleaned.equals(rev) ? "YES" : "NO");
    }
}
`,
      python: `s = input()
cleaned = ''.join(ch.lower() for ch in s if ch.isalnum())
print("YES" if cleaned == cleaned[::-1] else "NO")
`,
      javascript: `const s = readLine().replace(/[^a-z0-9]/gi, '').toLowerCase();
console.log(s === [...s].reverse().join('') ? 'YES' : 'NO');
`,
    },
  },
  {
    id: 'reverse-words',
    title: 'Reverse Words in String',
    difficulty: 'Medium',
    tags: ['String'],
    prompt: 'Given a line of text, reverse the order of words (collapse multiple spaces into single spaces).',
    cases: [
      { id: 'rw1', stdin: 'the sky is blue', expected: 'blue is sky the' },
      { id: 'rw2', stdin: '  hello   world  ', expected: 'world hello' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String[] words = sc.nextLine().trim().split("\\\\s+");
        Collections.reverse(Arrays.asList(words));
        System.out.println(String.join(" ", words));
    }
}
`,
      python: `print(" ".join(input().split()[::-1]))
`,
      javascript: `console.log(readLine().trim().split(/\\s+/).reverse().join(' '));
`,
    },
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz (1..n)',
    difficulty: 'Easy',
    tags: ['Loops', 'Conditionals'],
    prompt: 'Given integer n, print numbers 1 to n separated by newlines: Fizz for multiples of 3, Buzz for 5, FizzBuzz for both.',
    cases: [
      { id: 'fz1', stdin: '5', expected: '1\n2\nFizz\n4\nBuzz' },
      { id: 'fz2', stdin: '15', expected: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz' },
    ],
    starters: {
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        for (int i = 1; i <= n; i++) {
            if (i % 15 == 0) System.out.println("FizzBuzz");
            else if (i % 3 == 0) System.out.println("Fizz");
            else if (i % 5 == 0) System.out.println("Buzz");
            else System.out.println(i);
        }
    }
}
`,
      python: `n = int(input().strip())
for i in range(1, n + 1):
    if i % 15 == 0: print("FizzBuzz")
    elif i % 3 == 0: print("Fizz")
    elif i % 5 == 0: print("Buzz")
    else: print(i)
`,
      javascript: `const n = Number(readLine().trim());
for (let i = 1; i <= n; i++) {
  console.log(i % 15 === 0 ? 'FizzBuzz' : i % 3 === 0 ? 'Fizz' : i % 5 === 0 ? 'Buzz' : i);
}
`,
    },
  },
];
