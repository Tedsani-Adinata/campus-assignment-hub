import { BookOpen, Filter, Layers } from 'lucide-react';
import type { Course } from '../../shared/types/models';
import { SelectionDropdown } from '../../shared/components/SelectionDropdown';

export function CourseFilter({ courses, value, onChange }: {
  courses: Course[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="w-full min-w-0 sm:w-72 sm:shrink-0">
      <SelectionDropdown
        label="Filter kelas"
        showLabel={false}
        variant="filter"
        icon={Filter}
        neutral={value === 'semua'}
        value={value}
        onChange={onChange}
        items={[
          { id: 'semua', name: 'Semua kelas', detail: `${courses.length} kelas yang Anda ikuti`, icon: Layers },
          ...courses.map((course) => ({ id: course.id, name: course.name, detail: `${course.code} · ${course.classGroup}`, icon: BookOpen })),
        ]}
      />
    </div>
  );
}
