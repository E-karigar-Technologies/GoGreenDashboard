import React from 'react';
import { Rate, Tag, Tooltip } from 'antd';
import { StarFilled } from '@ant-design/icons';

const formatScore = (val) => (Number.isInteger(val) ? String(val) : val.toFixed(1));

export const OrderRatingCard = ({ ratingData, label = 'Customer Rating', compact = false }) => {
  if (!ratingData) return null;

  return (
    <div
      style={{
        marginTop: compact ? 8 : 0,
        padding: compact ? '6px 8px' : '8px 10px',
        borderRadius: 6,
        background: '#fffbeb',
        border: '1px solid #fde68a',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
        {label && (
          <span style={{ fontSize: compact ? '10.5px' : '11.5px', fontWeight: 700, color: '#92400e' }}>
            {label}
          </span>
        )}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Rate
            disabled
            allowHalf
            value={ratingData.rating}
            style={{ fontSize: compact ? 11 : 13, color: '#f59e0b', lineHeight: 1 }}
          />
          <Tag
            color="gold"
            style={{
              margin: 0,
              fontWeight: 700,
              fontSize: compact ? '10px' : '11px',
              lineHeight: compact ? '16px' : '18px',
              padding: '0 5px',
            }}
          >
            {formatScore(ratingData.rating)}/5
          </Tag>
        </div>
      </div>
      {ratingData.comment && (
        <div
          style={{
            marginTop: 4,
            fontSize: compact ? '11px' : '12px',
            color: '#78350f',
            fontStyle: 'italic',
            lineHeight: 1.35,
            wordBreak: 'break-word',
          }}
        >
          “{ratingData.comment}”
        </div>
      )}
    </div>
  );
};

export const OrderRatingPills = ({ vendorRating, riderRating }) => {
  if (!vendorRating && !riderRating) return null;

  const renderPill = (entityLabel, ratingData) => {
    if (!ratingData) return null;
    const tooltipContent = (
      <div>
        <div>
          <strong>{entityLabel} Rating:</strong> {formatScore(ratingData.rating)} / 5
        </div>
        {ratingData.comment && <div>“{ratingData.comment}”</div>}
      </div>
    );

    return (
      <Tooltip title={tooltipContent} key={entityLabel}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            fontSize: '10.5px',
            fontWeight: 700,
            color: '#92400e',
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 4,
            padding: '1px 6px',
            lineHeight: 1.35,
          }}
        >
          <StarFilled style={{ fontSize: 10, color: '#f59e0b' }} />
          <span>
            {entityLabel}: {formatScore(ratingData.rating)}
          </span>
        </span>
      </Tooltip>
    );
  };

  return (
    <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {renderPill('Vendor', vendorRating)}
      {renderPill('Rider', riderRating)}
    </div>
  );
};
